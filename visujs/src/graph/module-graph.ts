import type { ModuleKind } from '../types/module.js'
import { ModuleNode } from './module-node.js'

export class ModuleGraph {
  private nodes = new Map<string, ModuleNode>()
  private entries: string[] = []

  addEntry(id: string, path: string, kind: ModuleKind = 'js'): ModuleNode {
    this.entries.push(id)
    return this.addNode(id, path, kind)
  }

  addNode(id: string, path: string, kind: ModuleKind): ModuleNode {
    let node = this.nodes.get(id)
    if (!node) {
      node = new ModuleNode(id, path, kind)
      this.nodes.set(id, node)
    }
    return node
  }

  link(importerId: string, importeeId: string): void {
    const importer = this.nodes.get(importerId)
    const importee = this.nodes.get(importeeId)
    if (importer && importee) {
      importer.imports.add(importeeId)
      importee.importers.add(importerId)
    }
  }

  getNode(id: string): ModuleNode | undefined {
    return this.nodes.get(id)
  }

  getEntries(): string[] {
    return [...this.entries]
  }

  clear(): void {
    this.nodes.clear()
    this.entries = []
  }
}
