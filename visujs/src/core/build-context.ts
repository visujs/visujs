import { CacheManager } from '../cache/cache-manager.js'
import { ModuleGraph } from '../graph/module-graph.js'
import type { ResolvedConfig } from '../types/build.js'
import { Lifecycle } from './lifecycle.js'

export class BuildContext {
  readonly cache = new CacheManager()
  readonly graph = new ModuleGraph()
  readonly lifecycle = new Lifecycle()

  constructor(readonly config: ResolvedConfig) {}
}
