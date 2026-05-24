export type ModuleKind = 'js' | 'ts' | 'vue' | 'css' | 'json' | 'asset' | 'unknown'

export interface ModuleMeta {
  id: string
  path: string
  kind: ModuleKind
}
