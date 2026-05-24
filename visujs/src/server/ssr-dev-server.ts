import fs from 'node:fs'
import type http from 'node:http'
import path from 'node:path'
import net from 'node:net'
import esbuild from 'esbuild'
import chokidar from 'chokidar'
import type { WebSocket } from 'ws'
import { HMR_PATH } from '../core/constants.js'
import { isHmrEnabled } from '../core/resolve-dev-config.js'
import type { PluginContext } from '../types/plugin.js'
import type { ResolvedConfig, VisujsDevServer } from '../types/build.js'
import { injectHmr } from '../runtime/hydration.js'
import { generateVisujsFiles, injectPayload } from '../runtime/codegen.js'
import { tryServePublic } from './public-handler.js'
import { createVisujsEsbuildPlugin } from '../plugin/builtins/esbuild-vue-plugin.js'
import { printDevBanner } from '../utils/dev-banner.js'
import {
  openBrowser,
  resolveOpenTarget,
  resolveServerUrl,
  warnIfPortChanged,
} from '../utils/server.js'
import { isModuleRequest, loadModule } from './dev-modules.js'
import { applyHmrChange, attachHmrClient } from './hmr.js'
import { createDevHttpServer } from './dev-http.js'
import { getEsbuildAliases } from '../utils/alias.js'

interface RenderResult {
  html: string
  head: string
  payload: Record<string, unknown>
  statusCode: number
}

async function findAvailablePort(
  port: number,
  host: string | boolean,
  strict: boolean,
): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.once('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        if (strict) reject(new Error(`Port ${port} is already in use`))
        else resolve(findAvailablePort(port + 1, host, strict))
      } else {
        reject(err)
      }
    })
    server.once('listening', () => {
      server.close(() => resolve(port))
    })
    const listenHost = host === true || host === '0.0.0.0' ? undefined : String(host)
    server.listen(port, listenHost)
  })
}

async function bundleSsrServer(config: ResolvedConfig): Promise<string> {
  const entry = path.join(config.vue.visujsDir, 'entry-server.ts')
  const outfile = path.join(config.vue.visujsDir, 'dev', 'server.mjs')

  await fs.promises.mkdir(path.dirname(outfile), { recursive: true })

  const ctx: PluginContext = { config, root: config.root }

  await esbuild.build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    packages: 'external',
    alias: getEsbuildAliases(config, { client: false }),
    define: {
      'import.meta.env.BASE_URL': '"/"',
      'import.meta.env.SSR': 'true',
    },
    plugins: [createVisujsEsbuildPlugin(ctx, { ssr: true })],
    logLevel: 'silent',
  })

  return outfile
}

let serverModule: { render: (url: string) => Promise<RenderResult> } | null = null

async function loadServerRenderer(
  bundlePath: string,
): Promise<{ render: (url: string) => Promise<RenderResult> }> {
  const href = `${bundlePath}?t=${Date.now()}`
  return import(href)
}

function renderHtml(template: string, result: RenderResult): string {
  let html = template
    .replace('<!--visujs-html-->', result.html)
    .replace('<!--visujs-head-->', result.head)
  html = injectPayload(html, result.payload)
  return html
}

export async function createSsrDevServer(config: ResolvedConfig): Promise<VisujsDevServer> {
  const ctx: PluginContext = { config, root: config.root }

  for (const plugin of config.plugins) {
    await plugin.configureServer?.(ctx)
  }

  await generateVisujsFiles(config)

  const host = config.server.host === true ? '0.0.0.0' : String(config.server.host)
  const requestedPort = config.server.port
  const port = await findAvailablePort(
    requestedPort,
    host,
    config.server.strictPort,
  )
  warnIfPortChanged(requestedPort, port, config.server.strictPort)

  const moduleCache = new Map<string, string>()
  const clients = new Set<WebSocket>()
  const hmrEnabled = isHmrEnabled(config.visu.dev.hmr)
  const indexPath = path.join(config.vue.visujsDir, 'index.html')

  let bundlePath = await bundleSsrServer(config)
  serverModule = await loadServerRenderer(bundlePath)

  const hmrRuntime = {
    config,
    clients,
    moduleCache,
    regenerateVisujs: () => generateVisujsFiles(config),
    rebuildServer: async () => {
      moduleCache.clear()
      await generateVisujsFiles(config)
      bundlePath = await bundleSsrServer(config)
      serverModule = await loadServerRenderer(bundlePath)
    },
  }

  const onFileEvent = (event: 'change' | 'add' | 'unlink', file: string) => {
    void applyHmrChange(event, file, hmrRuntime)
  }

  const watcher = chokidar.watch(config.root, {
    ignored: (p) => {
      const normalized = p.replace(/\\/g, '/')
      return normalized.includes('/node_modules/') || normalized.includes('/.visujs/')
    },
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 80, pollInterval: 50 },
  })

  watcher.on('change', (file) => onFileEvent('change', file))
  watcher.on('add', (file) => onFileEvent('add', file))
  watcher.on('unlink', (file) => onFileEvent('unlink', file))

  const server = createDevHttpServer(config, async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost')
      let pathname = decodeURIComponent(url.pathname)

      if (config.base !== '/' && pathname.startsWith(config.base)) {
        pathname = pathname.slice(config.base.length) || '/'
      }

      const publicFile = await tryServePublic(pathname, config)
      if (publicFile) {
        res.writeHead(200, { 'Content-Type': publicFile.type })
        res.end(publicFile.data)
        return
      }

      if (isModuleRequest(pathname)) {
        const code = await loadModule(pathname, ctx, moduleCache)
        if (!code) {
          res.writeHead(404)
          res.end(`Module not found: ${pathname}`)
          return
        }
        res.writeHead(200, {
          'Content-Type': 'text/javascript; charset=utf-8',
          'Cache-Control': 'no-cache',
        })
        res.end(code)
        return
      }

      let template = await fs.promises.readFile(indexPath, 'utf-8')
      template = injectHmr(template, config.visu.dev.hmr)

      const renderUrl = pathname + url.search
      const result = await serverModule!.render(renderUrl)
      const html = renderHtml(template, result)

      res.writeHead(result.statusCode, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(html)
    } catch (err) {
      const message = err instanceof Error ? err.stack ?? err.message : String(err)
      res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(`<pre>${message}</pre>`)
    }
  })

  let wss: InstanceType<(typeof import('ws'))['WebSocketServer']> | null = null
  if (hmrEnabled) {
    const { WebSocketServer } = await import('ws')
    wss = new WebSocketServer({ noServer: true })
    server.on('upgrade', (req, socket, head) => {
      const url = new URL(req.url ?? '/', 'http://localhost')
      if (url.pathname === HMR_PATH) {
        wss!.handleUpgrade(req, socket, head, (ws) => {
          attachHmrClient(ws, clients)
        })
      } else {
        socket.destroy()
      }
    })
  }

  await new Promise<void>((resolve) => server.listen(port, host, resolve))

  const serverUrl = resolveServerUrl({ ...config, server: { ...config.server, host } }, port)

  await printDevBanner(config, port, host, { mode: 'dev' })

  const openUrl = resolveOpenTarget(serverUrl, config.server.open)
  if (openUrl) openBrowser(openUrl)

  return {
    config,
    url: serverUrl,
    close: async () => {
      await watcher.close()
      wss?.close()
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()))
      })
    },
  }
}
