import type { ModuleMeta } from './module.js'

export interface ModuleNode {
  meta: ModuleMeta
  importers: Set<string>
  imports: Set<string>
}

export interface ModuleGraphSnapshot {
  nodes: Map<string, ModuleNode>
  entryIds: string[]
}
