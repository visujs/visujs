import type { ModuleGraph } from './module-graph.js'

export class DependencyTracker {
  constructor(private graph: ModuleGraph) {}

  trackImport(importerId: string, importeeId: string): void {
    this.graph.link(importerId, importeeId)
  }
}
