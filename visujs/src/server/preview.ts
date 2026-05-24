import http from 'node:http'
import path from 'node:path'
import sirv from 'sirv'
import type { ResolvedConfig } from '../types/build.js'
import { fileExists } from '../utils/fs.js'
import { printDevBanner } from '../utils/dev-banner.js'
import { openBrowser, resolveOpenTarget, resolveServerUrl } from '../utils/server.js'
import { createSsrPreviewServer } from './ssr-preview.js'

export async function preview(config: ResolvedConfig): Promise<{ close: () => Promise<void> }> {
  const outDir = path.resolve(config.root, config.build.outDir)
  const host = config.server.host === true ? '0.0.0.0' : String(config.server.host)
  const port = config.server.port

  if (!(await fileExists(outDir))) {
    throw new Error(`Build introuvable: ${outDir}. Lancez "visujs build" d'abord.`)
  }

  if (config.vue.enabled && config.visu.ssr.mode === 'server') {
    const server = await createSsrPreviewServer(config, outDir, host, port)
    await printDevBanner(config, port, host, { mode: 'preview' })
    const url = resolveServerUrl(config, port)
    const openUrl = resolveOpenTarget(url, config.server.open)
    if (openUrl) openBrowser(openUrl)
    return {
      close: () =>
        new Promise((resolve, reject) => {
          server.close((err) => (err ? reject(err) : resolve()))
        }),
    }
  }

  const staticRoot = config.vue.enabled ? path.join(outDir, 'client') : outDir
  const serve = sirv(staticRoot, {
    dev: false,
    single: config.visu.ssr.mode === 'client',
  })
  const server = http.createServer((req, res) => {
    serve(req, res, () => {
      res.statusCode = 404
      res.end('Not Found')
    })
  })

  await new Promise<void>((resolve) => server.listen(port, host, resolve))

  await printDevBanner(config, port, host, { mode: 'preview' })
  const url = resolveServerUrl(config, port)
  const openUrl = resolveOpenTarget(url, config.server.open)
  if (openUrl) openBrowser(openUrl)

  return {
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()))
      }),
  }
}
