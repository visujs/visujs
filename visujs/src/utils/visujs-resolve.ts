import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)

/** Resolve `visujs/app` (and subpaths) to an absolute file. */
export function resolveVisujsAppModule(id: string): string | null {
  if (id !== 'visujs/app' && !id.startsWith('visujs/app/')) return null

  try {
    return require.resolve(id)
  } catch {
    const sub =
      id === 'visujs/app'
        ? 'runtime/index'
        : id.replace(/^visujs\/app\//, 'runtime/').replace(/\.(js|ts|mjs)$/, '')

    const roots = [
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
    ]

    for (const root of roots) {
      for (const ext of ['.ts', '.js', '.mjs']) {
        const file = path.join(root, `${sub}${ext}`)
        if (fs.existsSync(file)) return file
      }
    }

    return null
  }
}
