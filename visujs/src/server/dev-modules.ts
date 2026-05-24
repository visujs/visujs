import fs from 'node:fs'
import path from 'node:path'
import type { PluginContext } from '../types/plugin.js'
import { fileExists } from '../utils/fs.js'
import { stripQuery } from '../utils/path.js'
import { resolveId, toVisuId } from '../resolver/resolver.js'
import { runTransformPipeline } from '../transform/transform-pipeline.js'

export async function loadModule(
  pathname: string,
  ctx: PluginContext,
  cache: Map<string, string>,
): Promise<string | null> {
  const id = stripQuery(pathname)
  const cached = cache.get(id)
  if (cached) return cached

  let filePath: string
  if (id.startsWith('/@fs/')) {
    filePath = id.slice('/@fs/'.length)
  } else {
    const resolved = await resolveId(id, undefined, ctx)
    if (!resolved) return null
    filePath = resolved
  }

  if (!(await fileExists(filePath))) return null

  const code = await fs.promises.readFile(filePath, 'utf-8')
  const visuId = toVisuId(filePath, ctx.root)
  const output = await runTransformPipeline(code, visuId, ctx)

  cache.set(id, output)
  cache.set(visuId, output)
  return output
}

export function isModuleRequest(pathname: string): boolean {
  return (
    /\.(vue|ts|tsx|js|jsx|mjs|css|json)$/.test(pathname) ||
    pathname.startsWith('/@fs/') ||
    pathname.startsWith('/@visujs/') ||
    pathname.startsWith('/.visujs/')
  )
}

export function contentType(filePath: string): string {
  const ext = path.extname(filePath)
  const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.ts': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.woff2': 'font/woff2',
  }
  return types[ext] ?? 'application/octet-stream'
}
