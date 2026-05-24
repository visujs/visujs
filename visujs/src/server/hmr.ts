import path from 'node:path'
import type { WebSocket } from 'ws'
import type { ResolvedConfig } from '../types/build.js'
import { shouldBuildServerBundle } from '../core/resolve-ssr-config.js'
import { normalizePath, stripQuery } from '../utils/path.js'
import { toVisuId } from '../resolver/resolver.js'

export type HmrMessage =
  | { type: 'connected' }
  | { type: 'full-reload' }
  | { type: 'update'; path: string }

export function broadcastHmr(clients: Set<WebSocket>, message: HmrMessage): void {
  const payload = JSON.stringify(message)
  for (const client of clients) {
    if (client.readyState === 1) client.send(payload)
  }
}

export function attachHmrClient(ws: WebSocket, clients: Set<WebSocket>): void {
  clients.add(ws)
  ws.send(JSON.stringify({ type: 'connected' } satisfies HmrMessage))
  ws.on('close', () => clients.delete(ws))
}

type HmrAction =
  | { kind: 'full-reload'; regenerateVisujs?: boolean; rebuildServer?: boolean }
  | { kind: 'update'; path: string; rebuildServer?: boolean }

/** Fichiers générés par visujs — ne pas les traiter via le watcher (évite boucles rebuild). */
export function isGeneratedVisujsPath(filePath: string, config: ResolvedConfig): boolean {
  const abs = normalizePath(path.resolve(filePath))
  const visujs = normalizePath(config.vue.visujsDir)
  if (!isUnder(abs, visujs)) return false
  const rel = normalizePath(path.relative(visujs, abs))
  return rel.startsWith('dev/') || rel === 'dev'
}

export function classifyHmrChange(
  event: 'change' | 'add' | 'unlink',
  filePath: string,
  config: ResolvedConfig,
): HmrAction | null {
  const abs = path.resolve(filePath)
  const root = config.root
  const rel = normalizePath(path.relative(root, abs))

  if (isGeneratedVisujsPath(abs, config)) {
    return null
  }

  if (isUnder(abs, config.vue.visujsDir)) {
    return null
  }

  if (event === 'add' || event === 'unlink') {
    if (isUnder(abs, config.vue.pagesDir)) {
      return { kind: 'full-reload', regenerateVisujs: true, rebuildServer: true }
    }
  }

  if (isVisujsConfig(rel)) {
    return { kind: 'full-reload', rebuildServer: true }
  }

  if (samePath(abs, config.vue.appFile) || samePath(abs, config.vue.errorFile)) {
    return { kind: 'full-reload', regenerateVisujs: true, rebuildServer: true }
  }

  if (isUnder(abs, config.vue.publicDir)) {
    return { kind: 'full-reload' }
  }

  if (isUnder(abs, config.vue.pagesDir) && abs.endsWith('.vue')) {
    return {
      kind: 'update',
      path: toVisuId(abs, root),
      rebuildServer: shouldBuildServerBundle(config.visu.ssr),
    }
  }

  if (isUnder(abs, config.vue.appDir) && isHmrModule(abs)) {
    return { kind: 'update', path: toVisuId(abs, root) }
  }

  return { kind: 'full-reload', rebuildServer: shouldBuildServerBundle(config.visu.ssr) }
}

function isUnder(file: string, dir: string): boolean {
  const rel = path.relative(dir, file)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

function samePath(a: string, b: string): boolean {
  return normalizePath(path.resolve(a)) === normalizePath(path.resolve(b))
}

function isVisujsConfig(rel: string): boolean {
  return /^visujs\.config\./.test(rel)
}

function isHmrModule(file: string): boolean {
  return /\.(vue|ts|tsx|js|jsx|mjs|css)$/.test(file)
}

export function invalidateModuleCache(
  cache: Map<string, string>,
  modulePath: string,
): void {
  const id = stripQuery(modulePath)
  cache.delete(id)
  for (const key of [...cache.keys()]) {
    if (key === id || key.startsWith(`${id}?`)) cache.delete(key)
  }
}

export interface HmrRuntime {
  config: ResolvedConfig
  clients: Set<WebSocket>
  moduleCache: Map<string, string>
  regenerateVisujs?: () => Promise<void>
  rebuildServer?: () => Promise<void>
  applying?: boolean
  pending?: { event: 'change' | 'add' | 'unlink'; filePath: string } | null
}

export async function applyHmrChange(
  event: 'change' | 'add' | 'unlink',
  filePath: string,
  runtime: HmrRuntime,
): Promise<void> {
  if (runtime.applying) {
    runtime.pending = { event, filePath }
    return
  }

  const action = classifyHmrChange(event, filePath, runtime.config)
  if (!action) return

  runtime.applying = true
  try {
    await runHmrAction(event, filePath, runtime, action)
  } finally {
    runtime.applying = false
    const pending = runtime.pending
    runtime.pending = null
    if (pending) {
      await applyHmrChange(pending.event, pending.filePath, runtime)
    }
  }
}

async function runHmrAction(
  _event: 'change' | 'add' | 'unlink',
  _filePath: string,
  runtime: HmrRuntime,
  action: HmrAction,
): Promise<void> {
  if (action.regenerateVisujs && runtime.regenerateVisujs) {
    await runtime.regenerateVisujs()
  }

  if (action.kind === 'full-reload') {
    runtime.moduleCache.clear()
    if (action.rebuildServer && runtime.rebuildServer) {
      await runtime.rebuildServer()
    }
    broadcastHmr(runtime.clients, { type: 'full-reload' })
    return
  }

  invalidateModuleCache(runtime.moduleCache, action.path)

  if (action.rebuildServer && runtime.rebuildServer) {
    await runtime.rebuildServer()
  }

  broadcastHmr(runtime.clients, { type: 'update', path: action.path })
}
