import type { PageRoute } from '../types/router.js'

export function generateRoutesModule(routes: PageRoute[]): string {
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
