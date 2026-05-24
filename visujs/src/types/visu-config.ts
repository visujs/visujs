import type { Plugin } from './plugin.js'

/** WebSocket HMR — par défaut : host/port de la page, `ws` / `wss` selon HTTPS. */
export interface VisuHmrConfig {
  /** Host WebSocket (ex. `monsite.fr`). Omis = host de l’URL dans le navigateur. */
  host?: string
  /** `ws` ou `wss`. Omis = `wss` si `dev.https`, sinon `ws`. */
  protocol?: 'ws' | 'wss'
  /** Port WebSocket. Omis = `dev.port`. */
  port?: number
}

/** Certificats TLS pour `dev.https` (chemins relatifs à `rootDir`, PEM inline, ou Buffer). */
export interface VisuHttpsConfig {
  key: string | Buffer
  cert: string | Buffer
  passphrase?: string
}

/** Public visujs.config.ts schema (Nuxt-like). */
export interface VisuDevConfig {
  /** Port HTTP du serveur de dev (URL Local / Network). */
  port?: number
  host?: string | boolean
  /**
   * Ouvrir le navigateur au démarrage.
   * - `false` (défaut) : ne pas ouvrir
   * - `true` : URL locale du serveur
   * - `http(s)://…` : URL absolue (ex. `http://monsite.fr`)
   * - `/chemin` : URL locale + chemin (ex. `/about`)
   */
  open?: boolean | string
  strictPort?: boolean
  /** `true` exige key/cert ; préférer `{ key, cert }` (chemins ou `readFileSync`). */
  https?: boolean | VisuHttpsConfig
  /** HMR WebSocket. `false` pour désactiver. */
  hmr?: boolean | VisuHmrConfig
}

export interface ResolvedHmrConfig {
  enabled: boolean
  /** `null` = déduit de `location` côté client */
  clientHost: string | null
  protocol: 'ws' | 'wss'
  port: number
  path: string
}

export interface ResolvedDevConfig {
  hmr: ResolvedHmrConfig
}

export interface VisuPagesConfig {
  dir?: string
  extensions?: string[]
  caseSensitive?: boolean
  trailingSlash?: boolean
}

export interface VisuComponentsConfig {
  dirs?: string[]
  deep?: boolean
  extensions?: string[]
  global?: boolean
}

export interface VisuAutoImportsConfig {
  vue?: boolean
  composables?: boolean
  stores?: boolean
  utils?: boolean
}

export interface VisuSsrConfig {
  /**
   * Mode du renderer :
   * - `server` — SSR classique (défaut)
   * - `client` — CSR uniquement
   * - `static` — génération statique (SSG)
   */
  mode?: 'server' | 'client' | 'static'
  /**
   * Runtime d'exécution du serveur SSR :
   * - `node` | `bun` | `deno`
   */
  target?: 'node' | 'bun' | 'deno'
  /** @deprecated Préférer `ssr: false` ou `mode: 'client'`. */
  enabled?: boolean
  streaming?: boolean
  hydrateOnIdle?: boolean
}

export interface ResolvedSsrConfig {
  enabled: boolean
  mode: 'server' | 'client' | 'static'
  target: 'node' | 'bun' | 'deno'
  streaming: boolean
  hydrateOnIdle: boolean
}

export interface VisuBuildTargetConfig {
  target?: string
  format?: 'esm' | 'cjs'
}

export interface VisuBuildConfig {
  outDir?: string
  assetsDir?: string
  minify?: boolean
  sourcemap?: boolean | 'inline' | 'hidden'
  emptyOutDir?: boolean
  client?: VisuBuildTargetConfig
  server?: VisuBuildTargetConfig
  splitChunks?: boolean
  treeshake?: boolean
}

export interface VisuBundlerConfig {
  cache?: boolean
  parallel?: boolean
  sourceMaps?: boolean
  optimizeDeps?: boolean
}

export interface VisuTransformConfig {
  typescript?: boolean
  vue?: boolean
  env?: boolean
  autoImports?: boolean
  ssr?: boolean
}

export interface VisuRouterConfig {
  mode?: 'file' | 'manual'
  base?: string
  dynamicParams?: boolean
}

export interface VisuCacheConfig {
  enabled?: boolean
  dir?: string
  strategy?: 'content-hash' | 'mtime'
}

export interface VisuDebugConfig {
  enabled?: boolean
  verbose?: boolean
  graph?: boolean
  transform?: boolean
}

export type VisuPluginInput = Plugin | string

export interface VisuUserConfig {
  rootDir?: string
  srcDir?: string
  publicDir?: string
  /** `false` désactive le SSR (CSR). Objet ou `true` pour activer. */
  ssr?: boolean | VisuSsrConfig
  dev?: VisuDevConfig
  alias?: Record<string, string>
  extensions?: string[]
  pages?: VisuPagesConfig
  components?: VisuComponentsConfig
  autoImports?: VisuAutoImportsConfig
  build?: VisuBuildConfig
  bundler?: VisuBundlerConfig
  transform?: VisuTransformConfig
  plugins?: VisuPluginInput[]
  router?: VisuRouterConfig
  cache?: VisuCacheConfig
  debug?: VisuDebugConfig

  /** @deprecated Legacy flat config — prefer rootDir / dev / build. */
  root?: string
  base?: string
  index?: string
  server?: VisuDevConfig
  vue?: boolean | { enabled?: boolean; ssr?: boolean; appDir?: string; publicDir?: string }
  resolve?: { extensions?: string[] }
  esbuild?: {
    jsx?: 'transform' | 'automatic'
    jsxImportSource?: string
    define?: Record<string, string>
  }
}

export interface ResolvedVisuMeta {
  dev: ResolvedDevConfig
  alias: Record<string, string>
  pages: Required<Pick<VisuPagesConfig, 'dir' | 'extensions' | 'caseSensitive' | 'trailingSlash'>>
  components: Required<VisuComponentsConfig>
  autoImports: Required<VisuAutoImportsConfig>
  ssr: ResolvedSsrConfig
  cache: Required<VisuCacheConfig>
  debug: Required<VisuDebugConfig>
  bundler: Required<VisuBundlerConfig>
  transform: Required<VisuTransformConfig>
  router: Required<VisuRouterConfig>
}
