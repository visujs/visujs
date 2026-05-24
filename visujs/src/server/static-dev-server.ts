import fs from 'node:fs'
import type http from 'node:http'
import path from 'node:path'
import net from 'node:net'
import chokidar from 'chokidar'
import type { FSWatcher } from 'chokidar'
import type { WebSocket } from 'ws'
import { CACHE_DIR, HMR_PATH } from '../core/constants.js'
import { isHmrEnabled } from '../core/resolve-dev-config.js'
import type { PluginContext } from '../types/plugin.js'
import type { ResolvedConfig, VisujsDevServer } from '../types/build.js'
import { injectHmr } from '../runtime/hydration.js'
import { fileExists } from '../utils/fs.js'
import { printDevBanner } from '../utils/dev-banner.js'
import {
  openBrowser,
  resolveOpenTarget,
  resolveServerUrl,
  warnIfPortChanged,
} from '../utils/server.js'
import { contentType, isModuleRequest, loadModule } from './dev-modules.js'
import { applyHmrChange, attachHmrClient } from './hmr.js'
import { createDevHttpServer } from './dev-http.js'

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

function injectBase(html: string, base: string): string {
  if (base === '/') return html
  const tag = `<base href="${base.endsWith('/') ? base : base + '/'}">`
  if (html.includes('<head>')) return html.replace('<head>', `<head>\n  ${tag}`)
  return tag + html
}

function rewriteHtmlScripts(html: string): string {
  return html.replace(
    /<script\s+([^>]*?)src=["']([^"']+)["']([^>]*)>/gi,
    (full, before, src, after) => {
      if (src.startsWith('http') || src.startsWith('//')) return full
      const abs = src.startsWith('/') ? src : `/${src}`
      return `<script ${before}type="module" src="${abs}"${after}>`
    },
  )
}

export async function createStaticDevServer(config: ResolvedConfig): Promise<VisujsDevServer> {
  const ctx: PluginContext = { config, root: config.root }

  for (const plugin of config.plugins) {
    await plugin.configureServer?.(ctx)
  }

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
  const indexPath = path.join(config.root, config.index)

  let watcher: FSWatcher | null = null
  if (hmrEnabled) {
    watcher = chokidar.watch(config.root, {
      ignored: (p) => p.includes('node_modules') || p.includes(CACHE_DIR),
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 80, pollInterval: 50 },
    })

    const hmrRuntime = {
      config,
      clients,
      moduleCache,
    }

    const onFileEvent = (event: 'change' | 'add' | 'unlink', file: string) => {
      void applyHmrChange(event, file, hmrRuntime)
    }

    watcher.on('change', (file) => onFileEvent('change', file))
    watcher.on('add', (file) => onFileEvent('add', file))
    watcher.on('unlink', (file) => onFileEvent('unlink', file))
  }

  const server = createDevHttpServer(config, async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost')
      let pathname = decodeURIComponent(url.pathname)

      if (config.base !== '/' && pathname.startsWith(config.base)) {
        pathname = pathname.slice(config.base.length) || '/'
      }

      if (pathname === '/' || pathname === '/index.html') {
        if (!(await fileExists(indexPath))) {
          res.writeHead(404)
          res.end('index.html not found')
          return
        }
        let html = await fs.promises.readFile(indexPath, 'utf-8')
        html = injectBase(html, config.base)
        html = rewriteHtmlScripts(html)
        html = injectHmr(html, config.visu.dev.hmr)
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(html)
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

      const filePath = path.join(config.root, pathname.replace(/^\//, ''))
      if (await fileExists(filePath)) {
        const stat = await fs.promises.stat(filePath)
        if (stat.isFile()) {
          const data = await fs.promises.readFile(filePath)
          res.writeHead(200, { 'Content-Type': contentType(filePath) })
          res.end(data)
          return
        }
      }

      res.writeHead(404)
      res.end('Not Found')
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      res.writeHead(500)
      res.end(message)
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

  await new Promise<void>((resolve) => {
    server.listen(port, host, resolve)
  })

  const url = resolveServerUrl({ ...config, server: { ...config.server, host } }, port)

  await printDevBanner(config, port, host, { mode: 'dev' })

  const openUrl = resolveOpenTarget(url, config.server.open)
  if (openUrl) openBrowser(openUrl)

  return {
    config,
    url,
    close: async () => {
      await watcher?.close()
      wss?.close()
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()))
      })
    },
  }
}
