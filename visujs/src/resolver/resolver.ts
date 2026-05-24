import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import type { PluginContext } from '../types/plugin.js'
import { fileExists } from '../utils/fs.js'
import { resolveAliasPath } from '../utils/alias.js'
import { isAbsoluteUrl, normalizePath, stripQuery } from '../utils/path.js'

const require = createRequire(import.meta.url)

export async function resolveId(
  id: string,
  importer: string | undefined,
  ctx: PluginContext,
): Promise<string | null> {
  const cleanId = stripQuery(id)
  if (isAbsoluteUrl(cleanId) || cleanId.startsWith('\0')) return cleanId

  for (const plugin of ctx.config.plugins) {
    if (!plugin.resolveId) continue
    const result = await plugin.resolveId(cleanId, importer, ctx)
    if (result) return result
  }

  if (cleanId.startsWith('/@fs/')) {
    return cleanId.slice('/@fs/'.length)
  }

  if (cleanId.startsWith('/')) {
    return resolveRootRelative(cleanId, ctx)
  }

  if (cleanId.startsWith('.')) {
    if (!importer) return null
    const importerPath = importer.startsWith('/@fs/')
      ? importer.slice('/@fs/'.length)
      : path.join(ctx.root, importer.replace(/^\//, ''))
    const base = path.dirname(importerPath)
    return resolveWithExtensions(path.resolve(base, cleanId), ctx)
  }

  const aliasResolved = await resolveAlias(cleanId, ctx)
  if (aliasResolved) return aliasResolved

  return resolvePackage(cleanId, ctx.root)
}

async function resolveAlias(id: string, ctx: PluginContext): Promise<string | null> {
  const aliases = ctx.config.visu?.alias
  if (!aliases || Object.keys(aliases).length === 0) return null

  const entries = Object.entries(aliases).sort((a, b) => b[0].length - a[0].length)

  for (const [key, value] of entries) {
    if (id === key || id.startsWith(`${key}/`)) {
      const rest = id === key ? '' : id.slice(key.length + 1)
      const base = resolveAliasPath(ctx.root, value)
      const target = rest ? path.join(base, rest) : base
      return resolveWithExtensions(target, ctx)
    }
  }

  return null
}

async function resolveRootRelative(id: string, ctx: PluginContext): Promise<string | null> {
  const filePath = path.join(ctx.root, id.replace(/^\//, ''))
  return resolveWithExtensions(filePath, ctx)
}

async function resolveWithExtensions(
  filePath: string,
  ctx: PluginContext,
): Promise<string | null> {
  if (await fileExists(filePath)) {
    const stat = await fs.promises.stat(filePath)
    if (stat.isFile()) return filePath
    if (stat.isDirectory()) {
      return resolveWithExtensions(path.join(filePath, 'index'), ctx)
    }
  }

  for (const ext of ctx.config.resolve.extensions) {
    const withExt = filePath + ext
    if (await fileExists(withExt)) return withExt
  }

  for (const ext of ctx.config.resolve.extensions) {
    const indexFile = path.join(filePath, `index${ext}`)
    if (await fileExists(indexFile)) return indexFile
  }

  return null
}

async function resolvePackage(specifier: string, root: string): Promise<string | null> {
  try {
    const resolved = require.resolve(specifier, { paths: [root] })
    return resolved
  } catch {
    return null
  }
}

export function toVisuId(filePath: string, root: string): string {
  const normalized = normalizePath(filePath)
  const rootNorm = normalizePath(root)
  if (normalized.startsWith(rootNorm)) {
    const rel = normalized.slice(rootNorm.length).replace(/^\//, '')
    return `/${rel}`
  }
  return `/@fs/${normalized}`
}

export function visuIdToFsPath(id: string, root: string): string {
  if (id.startsWith('/@fs/')) return id.slice('/@fs/'.length)
  return path.join(root, id.replace(/^\//, ''))
}
