import fs from 'node:fs'
import path from 'node:path'
import { createJiti } from 'jiti'
import { vuePlugin, detectVue, resolveVueConfig } from '../plugin/builtins/vue-plugin.js'
import type { ResolvedConfig, UserConfig, VueOptions } from '../types/build.js'
import type { VisuUserConfig } from '../types/visu-config.js'
import { CONFIG_NAMES } from './constants.js'
import { resolveDevServerPort, resolveHmrConfig } from './resolve-dev-config.js'
import { resolveHttpsTls } from './resolve-https-config.js'
import { shouldBuildServerBundle } from './resolve-ssr-config.js'
import {
  isVisuUserConfig,
  legacyToVisuPartial,
  mergeVisuUserConfig,
  normalizeVisuConfig,
  resolveVisuMeta,
} from './normalize-visu-config.js'
import type { VisuDevConfig } from '../types/visu-config.js'

function mergeVueConfig(
  base?: boolean | VueOptions,
  ...overrides: (boolean | VueOptions | undefined)[]
): boolean | VueOptions | undefined {
  let current: boolean | VueOptions | undefined = base
  for (const next of overrides) {
    if (next === undefined) continue
    if (typeof current === 'object' && typeof next === 'object') {
      current = { ...current, ...next }
    } else {
      current = next
    }
  }
  return current
}

function findConfigFile(root: string, configFile?: string): string | undefined {
  if (configFile) {
    const resolved = path.resolve(root, configFile)
    if (!fs.existsSync(resolved)) throw new Error(`Config file not found: ${resolved}`)
    return resolved
  }
  for (const name of CONFIG_NAMES) {
    const candidate = path.join(root, name)
    if (fs.existsSync(candidate)) return candidate
  }
  return undefined
}

async function loadUserConfig(configPath: string): Promise<UserConfig | VisuUserConfig> {
  const jiti = createJiti(import.meta.url, { interopDefault: true, moduleCache: false })
  const mod = await jiti.import(configPath)
  const config = (mod as { default?: UserConfig | VisuUserConfig }).default ?? (mod as UserConfig)
  if (!config || typeof config !== 'object') {
    throw new Error(`Invalid config export in ${configPath}`)
  }
  return config
}

function toUserConfig(raw: UserConfig | VisuUserConfig): UserConfig {
  if (isVisuUserConfig(raw)) return normalizeVisuConfig(raw)
  return raw
}

function mergeUserConfigs(
  fileConfig: UserConfig | VisuUserConfig,
  inlineConfig: UserConfig | VisuUserConfig,
): UserConfig {
  if (isVisuUserConfig(fileConfig) || isVisuUserConfig(inlineConfig)) {
    const base = isVisuUserConfig(fileConfig) ? fileConfig : legacyToVisuPartial(fileConfig)
    const over = isVisuUserConfig(inlineConfig) ? inlineConfig : legacyToVisuPartial(inlineConfig)
    const legacyFile = isVisuUserConfig(fileConfig) ? ({} as UserConfig) : fileConfig
    const legacyInline = isVisuUserConfig(inlineConfig) ? ({} as UserConfig) : inlineConfig
    const mergedVisu = mergeVisuUserConfig(base, over)
    const fromVisu = normalizeVisuConfig(mergedVisu)
    return {
      ...fromVisu,
      ...legacyFile,
      server: { ...fromVisu.server, ...legacyFile.server, ...legacyInline.server },
      build: { ...fromVisu.build, ...legacyFile.build, ...legacyInline.build },
      vue: mergeVueConfig(fromVisu.vue, legacyFile.vue, legacyInline.vue),
      plugins: [
        ...(fromVisu.plugins ?? []),
        ...(legacyFile.plugins ?? []),
        ...(legacyInline.plugins ?? []),
      ],
      esbuild: { ...fromVisu.esbuild, ...legacyFile.esbuild, ...legacyInline.esbuild },
      visu: fromVisu.visu,
      _visuDev: fromVisu._visuDev,
    }
  }

  return {
    ...fileConfig,
    ...inlineConfig,
    server: { ...fileConfig.server, ...inlineConfig.server },
    build: { ...fileConfig.build, ...inlineConfig.build },
    resolve: { ...fileConfig.resolve, ...inlineConfig.resolve },
    esbuild: { ...fileConfig.esbuild, ...inlineConfig.esbuild },
    vue:
      typeof fileConfig.vue === 'object' && typeof inlineConfig.vue === 'object'
        ? { ...fileConfig.vue, ...inlineConfig.vue }
        : (inlineConfig.vue ?? fileConfig.vue),
    plugins: [...(fileConfig.plugins ?? []), ...(inlineConfig.plugins ?? [])],
  }
}

export async function resolveConfig(
  inlineConfig: UserConfig | VisuUserConfig = {},
  options: { configFile?: string; command: 'serve' | 'build' | 'preview' } = {
    command: 'serve',
  },
): Promise<ResolvedConfig> {
  const root = path.resolve(inlineConfig.root ?? process.cwd())
  const configPath = findConfigFile(root, options.configFile)
  const fileRaw = configPath ? await loadUserConfig(configPath) : {}
  const merged = mergeUserConfigs(toUserConfig(fileRaw), toUserConfig(inlineConfig))

  const vueEnabled = await detectVue(root, merged.vue)
  const vue = resolveVueConfig(root, vueEnabled, merged.vue)
  const plugins = [...(merged.plugins ?? [])]
  if (vue.enabled && !plugins.some((p) => p.name === 'visujs:vue')) {
    plugins.unshift(vuePlugin())
  }

  const server = merged.server ?? {}
  const build = merged.build ?? {}
  const resolvedPort = resolveDevServerPort(merged, options.command)
  const visuDev: VisuDevConfig | undefined = merged._visuDev
  const { https: httpsEnabled, tls } = resolveHttpsTls(root, visuDev?.https)
  const visu = {
    ...(merged.visu ?? resolveVisuMeta(root, {}, vue.ssr)),
    dev: { hmr: resolveHmrConfig(visuDev, resolvedPort, httpsEnabled) },
  }

  return {
    root,
    base: merged.base ?? visu.router.base ?? '/',
    index: merged.index ?? 'index.html',
    configFile: configPath,
    server: {
      port: resolvedPort,
      host: server.host ?? 'localhost',
      open: server.open ?? false,
      strictPort: server.strictPort ?? false,
      https: httpsEnabled,
      tls,
    },
    build: {
      outDir: build.outDir ?? 'dist',
      assetsDir: build.assetsDir ?? 'assets',
      target: build.target ?? 'es2020',
      minify: build.minify ?? true,
      sourcemap: build.sourcemap ?? false,
      emptyOutDir: build.emptyOutDir ?? true,
    },
    vue: {
      ...vue,
      ssr: vue.enabled && shouldBuildServerBundle(visu.ssr),
    },
    visu,
    plugins,
    resolve: {
      extensions: merged.resolve?.extensions ?? [
        '.vue', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.json',
      ],
    },
    esbuild: merged.esbuild ?? {},
  }
}
