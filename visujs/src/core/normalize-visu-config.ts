import path from 'node:path'
import { DEFAULT_DEV_PORT, HMR_PATH } from './constants.js'
import type { Plugin } from '../types/plugin.js'
import type { UserConfig } from '../types/build.js'
import type {
  ResolvedSsrConfig,
  ResolvedVisuMeta,
  VisuSsrConfig,
  VisuUserConfig,
} from '../types/visu-config.js'
import { resolveSsrConfig } from './resolve-ssr-config.js'

export function isVisuUserConfig(config: unknown): config is VisuUserConfig {
  if (!config || typeof config !== 'object') return false
  const o = config as Record<string, unknown>
  return (
    'rootDir' in o ||
    'srcDir' in o ||
    'publicDir' in o ||
    'dev' in o ||
    'bundler' in o ||
    'transform' in o ||
    'autoImports' in o ||
    'pages' in o ||
    'components' in o ||
    'cache' in o ||
    ('ssr' in o && (typeof o.ssr === 'object' || o.ssr === true))
  )
}

export function resolveSsrEnabled(ssr?: boolean | VisuSsrConfig): boolean {
  return resolveSsrConfig(ssr).enabled
}

export function resolveVisuMeta(
  root: string,
  visu: VisuUserConfig,
  vueSsrFallback = true,
): ResolvedVisuMeta {
  const ssr = resolveSsrConfig(visu.ssr, vueSsrFallback)

  return {
    dev: {
      hmr: {
        enabled: true,
        clientHost: null,
        protocol: 'ws',
        port: DEFAULT_DEV_PORT,
        path: HMR_PATH,
      },
    },
    alias: visu.alias ?? {},
    pages: {
      dir: visu.pages?.dir ?? 'pages',
      extensions: visu.pages?.extensions ?? ['.vue'],
      caseSensitive: visu.pages?.caseSensitive ?? false,
      trailingSlash: visu.pages?.trailingSlash ?? false,
    },
    components: {
      dirs: visu.components?.dirs ?? ['components'],
      deep: visu.components?.deep ?? true,
      extensions: visu.components?.extensions ?? ['.vue'],
      global: visu.components?.global ?? true,
    },
    autoImports: {
      vue: visu.autoImports?.vue ?? true,
      composables: visu.autoImports?.composables ?? true,
      stores: visu.autoImports?.stores ?? true,
      utils: visu.autoImports?.utils ?? false,
    },
    ssr,
    cache: {
      enabled: visu.cache?.enabled ?? true,
      dir: visu.cache?.dir ?? path.join('.visujs', 'cache'),
      strategy: visu.cache?.strategy ?? 'content-hash',
    },
    debug: {
      enabled: visu.debug?.enabled ?? false,
      verbose: visu.debug?.verbose ?? false,
      graph: visu.debug?.graph ?? false,
      transform: visu.debug?.transform ?? false,
    },
    bundler: {
      cache: visu.bundler?.cache ?? true,
      parallel: visu.bundler?.parallel ?? true,
      sourceMaps: visu.bundler?.sourceMaps ?? true,
      optimizeDeps: visu.bundler?.optimizeDeps ?? true,
    },
    transform: {
      typescript: visu.transform?.typescript ?? true,
      vue: visu.transform?.vue ?? true,
      env: visu.transform?.env ?? true,
      autoImports: visu.transform?.autoImports ?? true,
      ssr: visu.transform?.ssr ?? true,
    },
    router: {
      mode: visu.router?.mode ?? 'file',
      base: visu.router?.base ?? '/',
      dynamicParams: visu.router?.dynamicParams ?? true,
    },
  }
}

function pickPlugins(plugins?: VisuUserConfig['plugins']): Plugin[] {
  if (!plugins?.length) return []
  return plugins.filter((p): p is Plugin => typeof p === 'object' && p !== null && 'name' in p)
}

export function normalizeVisuConfig(visu: VisuUserConfig): UserConfig {
  const root = visu.rootDir ?? visu.root ?? '.'
  const srcDir = visu.srcDir ?? 'app'
  const dev = visu.dev ?? visu.server ?? {}
  const build = visu.build ?? {}
  const ssrEnabled = resolveSsrConfig(visu.ssr).enabled
  const pagesDir = visu.pages?.dir ?? 'pages'
  const meta = resolveVisuMeta(root, visu)

  const clientTarget = build.client?.target
  const buildTarget =
    clientTarget === 'browser' || clientTarget === undefined
      ? 'es2020'
      : clientTarget

  return {
    root,
    base: meta.router.base,
    index: visu.index,
    server: {
      port: dev.port ?? visu.server?.port,
      host: dev.host ?? visu.server?.host,
      open: dev.open ?? visu.server?.open,
      strictPort: dev.strictPort ?? visu.server?.strictPort,
    },
    build: {
      outDir: build.outDir ?? 'dist',
      assetsDir: build.assetsDir ?? 'assets',
      minify: build.minify,
      sourcemap: build.sourcemap,
      target: buildTarget,
      emptyOutDir: build.emptyOutDir,
    },
    vue: {
      enabled: visu.vue === false ? false : true,
      ssr: ssrEnabled,
      appDir: srcDir,
      publicDir: visu.publicDir ?? 'public',
      pagesDir,
      srcDir,
    },
    resolve: {
      extensions: visu.extensions ?? visu.resolve?.extensions,
    },
    plugins: pickPlugins(visu.plugins),
    esbuild: visu.esbuild,
    visu: meta,
    _visuDev: dev,
  }
}

export function legacyToVisuPartial(config: UserConfig): VisuUserConfig {
  const vue = typeof config.vue === 'object' ? config.vue : undefined
  return {
    rootDir: config.root,
    dev: config.server,
    build: config.build,
    ssr: vue?.ssr,
    srcDir: vue?.appDir ?? vue?.srcDir,
    publicDir: vue?.publicDir,
    extensions: config.resolve?.extensions,
    plugins: config.plugins,
    esbuild: config.esbuild,
    router: config.base ? { base: config.base } : undefined,
  }
}

export function mergeVisuUserConfig(
  base: VisuUserConfig,
  override: VisuUserConfig,
): VisuUserConfig {
  return {
    ...base,
    ...override,
    dev: {
      ...base.dev,
      ...override.dev,
      ...override.server,
      https:
        typeof base.dev?.https === 'object' && typeof override.dev?.https === 'object'
          ? { ...base.dev.https, ...override.dev.https }
          : (override.dev?.https ?? base.dev?.https ?? override.server?.https),
      hmr:
        typeof base.dev?.hmr === 'object' && typeof override.dev?.hmr === 'object'
          ? { ...base.dev.hmr, ...override.dev.hmr }
          : (override.dev?.hmr ?? base.dev?.hmr),
    },
    server: { ...base.server, ...override.server, ...override.dev },
    build: {
      ...base.build,
      ...override.build,
      client: { ...base.build?.client, ...override.build?.client },
      server: { ...base.build?.server, ...override.build?.server },
    },
    pages: { ...base.pages, ...override.pages },
    components: { ...base.components, ...override.components },
    autoImports: { ...base.autoImports, ...override.autoImports },
    ssr:
      typeof base.ssr === 'object' && typeof override.ssr === 'object'
        ? { ...base.ssr, ...override.ssr }
        : (override.ssr ?? base.ssr),
    alias: { ...base.alias, ...override.alias },
    cache: { ...base.cache, ...override.cache },
    debug: { ...base.debug, ...override.debug },
    bundler: { ...base.bundler, ...override.bundler },
    transform: { ...base.transform, ...override.transform },
    router: { ...base.router, ...override.router },
    plugins: [...(base.plugins ?? []), ...(override.plugins ?? [])],
    vue:
      typeof base.vue === 'object' && typeof override.vue === 'object'
        ? { ...base.vue, ...override.vue }
        : (override.vue ?? base.vue),
    esbuild: { ...base.esbuild, ...override.esbuild },
    resolve: { ...base.resolve, ...override.resolve },
  }
}
