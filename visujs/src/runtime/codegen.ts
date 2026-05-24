import fs from 'node:fs'
import path from 'node:path'
import type { ResolvedConfig } from '../types/build.js'
import { fileExists } from '../utils/fs.js'
import { normalizePath } from '../utils/path.js'
import { scanPages, type PageRoute } from '../router/page-scanner.js'

export async function generateVisujsFiles(config: ResolvedConfig): Promise<void> {
  const { root, vue } = config
  const visujsDir = vue.visujsDir

  await fs.promises.mkdir(visujsDir, { recursive: true })

  const routes = await scanPages(vue.pagesDir, root)
  const hasApp = await fileExists(vue.appFile)
  const hasError = await fileExists(vue.errorFile)

  if (!hasApp) {
    throw new Error(
      `app.vue introuvable. Créez ${normalizePath(path.relative(root, vue.appFile))}`,
    )
  }

  await fs.promises.writeFile(
    path.join(visujsDir, 'routes.ts'),
    generateRoutesModule(routes),
    'utf-8',
  )

  await fs.promises.writeFile(
    path.join(visujsDir, 'create-app.ts'),
    generateCreateApp(vue.appImport),
    'utf-8',
  )

  await fs.promises.writeFile(
    path.join(visujsDir, 'entry-client.ts'),
    generateEntryClient(),
    'utf-8',
  )

  await fs.promises.writeFile(
    path.join(visujsDir, 'entry-server.ts'),
    generateEntryServer(vue.errorImport, hasError),
    'utf-8',
  )

  await fs.promises.writeFile(
    path.join(visujsDir, 'index.html'),
    generateIndexHtml(),
    'utf-8',
  )
}

function generateRoutesModule(routes: PageRoute[]): string {
  const items = routes
    .map(
      (r) => `  {
    path: ${JSON.stringify(r.path)},
    name: ${JSON.stringify(r.name)},
    component: () => import(${JSON.stringify(r.componentImport)}),
  }`,
    )
    .join(',\n')

  return `import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
${items}
]
`
}

function generateCreateApp(appImport: string): string {
  return `import { createSSRApp, type App } from 'vue'
import {
  createMemoryHistory,
  createRouter,
  createWebHistory,
  type Router,
} from 'vue-router'
import {
  VISUJS_PAYLOAD_KEY,
  VISUJS_HEAD_KEY,
  VISUJS_HEAD_PAYLOAD_KEY,
  createHeadManager,
  setupClientHead,
  getSsrContext,
  VisuLink,
  VisuView,
  type HeadInput,
  type HeadManager,
} from 'visujs/app'
import { routes } from '/.visujs/routes.ts'
import App from ${JSON.stringify(appImport)}

export interface VisujsApp {
  app: App
  router: Router
  head: HeadManager
}

export function createVisujsApp(payload: Record<string, unknown> = {}): VisujsApp {
  const app = createSSRApp(App)
  const isServer = typeof window === 'undefined'

  app.provide(VISUJS_PAYLOAD_KEY, payload)

  const savedHead = payload[VISUJS_HEAD_PAYLOAD_KEY] as HeadInput | undefined
  const ctx = getSsrContext()
  const head = ctx?.head ?? createHeadManager()
  if (!ctx && savedHead) head.restore(savedHead)

  app.provide(VISUJS_HEAD_KEY, head)

  const router = createRouter({
    history: isServer
      ? createMemoryHistory((import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/')
      : createWebHistory((import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'),
    routes,
  })

  app.use(router)

  app.component('VisuLink', VisuLink)
  app.component('VisuView', VisuView)

  if (!isServer) {
    setupClientHead(app, head)
  }

  return { app, router, head }
}
`
}

function generateEntryClient(): string {
  return `import { getClientPayload } from 'visujs/app'
import { createVisujsApp } from '/.visujs/create-app.ts'

const payload = getClientPayload()
const { app, router } = createVisujsApp(payload)

globalThis.__visujsRouter = router

router.isReady().then(() => {
  app.mount('#app', true)
})
`
}

function generateEntryServer(errorImport: string, hasError: boolean): string {
  const errorImportLine = hasError
    ? `import ErrorPage from ${JSON.stringify(errorImport)}`
    : ''
  const errorRender = hasError
    ? `async function renderErrorPage(error: unknown, payload: Record<string, unknown>) {
  const { normalizeVisujsError } = await import('visujs/app')
  const { createSSRApp, h } = await import('vue')
  const { renderToString } = await import('vue/server-renderer')
  const err = normalizeVisujsError(error)
  const app = createSSRApp({ render: () => h(ErrorPage, { error: err }) })
  return {
    html: await renderToString(app),
    head: '',
    payload,
    statusCode: err.statusCode ?? 500,
  }
}`
    : `async function renderErrorPage(error: unknown, payload: Record<string, unknown>) {
  const message = error instanceof Error ? error.stack ?? error.message : String(error)
  return { html: '<pre>' + message + '</pre>', head: '', payload, statusCode: 500 }
}`

  return `import { renderToString } from 'vue/server-renderer'
import { runWithSsrContext, attachHeadToSsrPayload } from 'visujs/app'
import { createVisujsApp } from '/.visujs/create-app.ts'
${errorImportLine}

export interface RenderResult {
  html: string
  head: string
  payload: Record<string, unknown>
  statusCode: number
}

${errorRender}

export async function render(url: string): Promise<RenderResult> {
  const payload: Record<string, unknown> = {}

  try {
    return await runWithSsrContext({ url, payload }, async () => {
      const { app, router, head } = createVisujsApp(payload)
      await router.push(url)
      await router.isReady()
      const html = await renderToString(app)
      const headHtml = attachHeadToSsrPayload(head, payload)
      return { html, head: headHtml, payload, statusCode: 200 }
    })
  } catch (error) {
    return renderErrorPage(error, payload)
  }
}
`
}

function generateIndexHtml(): string {
  return `<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <!--visujs-head-->
  </head>
  <body>
    <div id="app"><!--visujs-html--></div>
    <!--visujs-payload-->
    <script type="module" src="/@visujs/entry-client"></script>
  </body>
</html>
`
}

export { getVisujsDir } from '../fs/app-paths.js'

export function injectPayload(template: string, payload: Record<string, unknown>): string {
  const script = `<script>window.__VISUJS_PAYLOAD__=${JSON.stringify(payload)}</script>`
  if (template.includes('<!--visujs-payload-->')) {
    return template.replace('<!--visujs-payload-->', script)
  }
  return template.replace('</body>', `${script}\n</body>`)
}
