import fs from 'node:fs'
import path from 'node:path'
import type { ResolvedConfig } from '../types/build.js'
import { injectPayload } from '../runtime/codegen.js'
import { scanPages } from '../router/page-scanner.js'

function renderHtml(template: string, result: {
  html: string
  head: string
  payload: Record<string, unknown>
}): string {
  let html = template
    .replace('<!--visujs-html-->', result.html)
    .replace('<!--visujs-head-->', result.head)
  return injectPayload(html, result.payload)
}

function routeToOutFile(clientOut: string, routePath: string): string {
  if (routePath === '/') return path.join(clientOut, 'index.html')
  const clean = routePath.replace(/^\//, '').replace(/\/$/, '')
  return path.join(clientOut, clean, 'index.html')
}

export async function prerenderStaticRoutes(
  config: ResolvedConfig,
  clientOut: string,
  renderBundle: string,
): Promise<void> {
  const href = `${renderBundle}?t=${Date.now()}`
  const { render } = (await import(href)) as {
    render: (url: string) => Promise<{
      html: string
      head: string
      payload: Record<string, unknown>
      statusCode: number
    }>
  }

  const templatePath = path.join(clientOut, 'index.html')
  const template = await fs.promises.readFile(templatePath, 'utf-8')
  const routes = await scanPages(config.vue.pagesDir, config.root)

  for (const route of routes) {
    const result = await render(route.path)
    const html = renderHtml(template, result)
    const outFile = routeToOutFile(clientOut, route.path)
    await fs.promises.mkdir(path.dirname(outFile), { recursive: true })
    await fs.promises.writeFile(outFile, html, 'utf-8')
  }
}
