import type https from 'node:https'
import type { Plugin } from './plugin.js'
import type { ResolvedVisuMeta } from './visu-config.js'

export interface ServerOptions {
  port?: number
  host?: string | boolean
  open?: boolean | string
  strictPort?: boolean
  https?: boolean
  tls?: https.ServerOptions
}

export interface BuildOptions {
  outDir?: string
  assetsDir?: string
  target?: string | string[]
  minify?: boolean
  sourcemap?: boolean | 'inline' | 'hidden'
  emptyOutDir?: boolean
}

export interface VueOptions {
  enabled?: boolean
  ssr?: boolean
  appDir?: string
  publicDir?: string
  pagesDir?: string
  appFile?: string
  /** Alias of appDir (defineVisuConfig srcDir). */
  srcDir?: string
}

export interface UserConfig {
  root?: string
  base?: string
  index?: string
  server?: ServerOptions
  build?: BuildOptions
  vue?: boolean | VueOptions
  plugins?: Plugin[]
  resolve?: { extensions?: string[] }
  esbuild?: {
    jsx?: 'transform' | 'automatic'
    jsxImportSource?: string
    define?: Record<string, string>
  }
  /** Filled when loading defineVisuConfig() — internal use. */
  visu?: ResolvedVisuMeta
  /** Config `dev` brute (hmr, https…) — résolution interne. */
  _visuDev?: import('./visu-config.js').VisuDevConfig
}

export interface ResolvedVueConfig {
  enabled: boolean
  ssr: boolean
  appDir: string
  publicDir: string
  pagesDir: string
  appFile: string
  errorFile: string
  appImport: string
  errorImport: string
  visujsDir: string
}

export interface ResolvedServerConfig {
  port: number
  host: string | boolean
  open: boolean | string
  strictPort: boolean
  https: boolean
  tls?: https.ServerOptions
}

export interface ResolvedConfig extends Required<Pick<UserConfig, 'root' | 'base' | 'index'>> {
  configFile?: string
  server: ResolvedServerConfig
  build: Required<BuildOptions>
  vue: ResolvedVueConfig
  visu: ResolvedVisuMeta
  plugins: Plugin[]
  resolve: { extensions: string[] }
  esbuild: NonNullable<UserConfig['esbuild']>
}

export interface VisujsDevServer {
  config: ResolvedConfig
  url: string
  close(): Promise<void>
}

export type VisuDevServer = VisujsDevServer
