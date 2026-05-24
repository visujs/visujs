import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import type { ResolvedConfig } from '../types/build.js'
import { injectPayload } from '../runtime/codegen.js'
import { fileExists } from '../utils/fs.js'
import { tryServeStatic } from './serve-static.js'

interface RenderResult {
  html: string
  head: string
  payload: Record<string, unknown>
  statusCode: number
}

export async function createSsrPreviewServer(
  config: ResolvedConfig,
  outDir: string,
  host: string,
  port: number,
): Promise<http.Server> {
  const clientRoot = path.join(outDir, 'client')
  const renderPath = path.join(outDir, 'server', 'render.mjs')
  const assetsPrefix = `/${config.build.assetsDir}`

  if (!(await fileExists(renderPath))) {
    throw new Error(`Build SSR introuvable: ${renderPath}. Lancez "visujs build".`)
  }

  const template = await fs.promises.readFile(
    path.join(clientRoot, 'index.html'),
    'utf-8',
  )

  const renderHref = `${pathToFileURL(renderPath).href}?t=${Date.now()}`
  const { render } = (await import(renderHref)) as {
    render: (url: string) => Promise<RenderResult>
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost')

      if (
        url.pathname.startsWith(assetsPrefix) ||
        (url.pathname.includes('.') && url.pathname !== '/')
      ) {
        if (tryServeStatic(clientRoot, req, res)) return
        res.statusCode = 404
        res.end('Not Found')
        return
      }

      const result = await render(url.pathname + url.search)
      let doc = template
        .replace('<!--visujs-html-->', result.html)
        .replace('<!--visujs-head-->', result.head)
      doc = injectPayload(doc, result.payload)

      res.writeHead(result.statusCode, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(doc)
    } catch (err) {
      const message = err instanceof Error ? err.stack ?? err.message : String(err)
      res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(`<pre>${message}</pre>`)
    }
  })

  await new Promise<void>((resolve) => server.listen(port, host, resolve))
  return server
}
