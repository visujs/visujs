import type { ModuleKind } from '../types/module.js'

export class ModuleNode {
  readonly importers = new Set<string>()
  readonly imports = new Set<string>()

  constructor(
    readonly id: string,
    readonly path: string,
    readonly kind: ModuleKind,
  ) {}
}
