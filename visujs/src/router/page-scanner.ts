import fs from 'node:fs'
import path from 'node:path'
import { normalizePath } from '../utils/path.js'

export interface PageRoute {
  path: string
  name: string
  componentImport: string
}

export async function scanPages(pagesDir: string, root: string): Promise<PageRoute[]> {
  if (!fs.existsSync(pagesDir)) return []

  const files = await collectVueFiles(pagesDir)
  const routes = files
    .map((file) => filePathToRoute(file, pagesDir, root))
    .sort((a, b) => a.path.localeCompare(b.path))

  if (!routes.some((r) => r.path === '/')) {
    throw new Error(
      `Aucune page d'accueil trouvée. Créez ${normalizePath(path.relative(root, path.join(pagesDir, 'index.vue')))}`,
    )
  }

  return routes
}

async function collectVueFiles(dir: string): Promise<string[]> {
  const out: string[] = []
  const entries = await fs.promises.readdir(dir, { withFileTypes: true })

  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...(await collectVueFiles(full)))
    } else if (entry.name.endsWith('.vue')) {
      out.push(full)
    }
  }

  return out
}

export function filePathToRoute(file: string, pagesDir: string, root: string): PageRoute {
  const rel = path.relative(pagesDir, file).replace(/\.vue$/, '')
  const segments = rel.split(path.sep)
  const routeSegments: string[] = []

  for (const seg of segments) {
    if (seg === 'index') continue

    if (seg.startsWith('[...') && seg.endsWith(']')) {
      const name = seg.slice(4, -1)
      routeSegments.push(`:${name}(.*)*`)
      continue
    }

    if (seg.startsWith('[') && seg.endsWith(']')) {
      routeSegments.push(`:${seg.slice(1, -1)}`)
      continue
    }

    routeSegments.push(seg)
  }

  const routePath = '/' + routeSegments.join('/')
  const name = routeSegments.join('-') || 'index'
  const importPath = normalizePath('/' + path.relative(root, file))

  return {
    path: routePath === '/index' ? '/' : routePath.replace(/\/index$/, '') || '/',
    name,
    componentImport: importPath,
  }
}
