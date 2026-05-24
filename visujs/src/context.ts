import type { CacheManager } from './cache/cache-manager.js'
import type { BuildContext } from './core/build-context.js'

let globalContext: BuildContext | null = null

export function setGlobalContext(ctx: BuildContext): void {
  globalContext = ctx
}

export function getGlobalContext(): BuildContext | null {
  return globalContext
}

export function getCache(): CacheManager {
  if (!globalContext) throw new Error('[visujs] Build context not initialized')
  return globalContext.cache
}
