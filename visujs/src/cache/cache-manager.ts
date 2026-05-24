import { ModuleCache } from './module-cache.js'

export class CacheManager {
  readonly modules = new ModuleCache()

  clearAll(): void {
    this.modules.clear()
  }
}
