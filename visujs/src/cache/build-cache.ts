import path from 'node:path'
import type { ResolvedConfig } from '../types/build.js'

export function getBuildCacheDir(config: ResolvedConfig): string {
  if (!config.visu.cache.enabled) {
    return path.join(config.vue.visujsDir, 'cache-disabled')
  }
  return path.resolve(config.root, config.visu.cache.dir)
}
