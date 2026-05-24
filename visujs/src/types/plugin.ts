import type { ResolvedConfig } from './build.js'

export interface PluginContext {
  config: ResolvedConfig
  root: string
}

export interface Plugin {
  name: string
  configureServer?: (ctx: PluginContext) => void | Promise<void>
  transform?: (
    code: string,
    id: string,
    ctx: PluginContext,
  ) => Promise<{ code: string; map?: string } | null | undefined> | { code: string; map?: string } | null | undefined
  resolveId?: (
    id: string,
    importer: string | undefined,
    ctx: PluginContext,
  ) => string | null | undefined | Promise<string | null | undefined>
}
