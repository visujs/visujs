import type { ResolvedSsrConfig, VisuSsrConfig } from '../types/visu-config.js'

export type VisuSsrRendererMode = ResolvedSsrConfig['mode']
export type VisuSsrRuntimeTarget = ResolvedSsrConfig['target']

/** @deprecated Ancien `ssr.mode` runtime — migré vers `target`. */
const LEGACY_RUNTIME_MODES = new Set(['node', 'edge', 'bun'])

export type { ResolvedSsrConfig }

export function resolveSsrConfig(
  ssr?: boolean | VisuSsrConfig,
  fallbackEnabled = true,
): ResolvedSsrConfig {
  if (ssr === false) {
    return {
      enabled: false,
      mode: 'client',
      target: 'node',
      streaming: false,
      hydrateOnIdle: false,
    }
  }

  const raw: VisuSsrConfig = typeof ssr === 'object' ? ssr : {}

  if (raw.enabled === false) {
    return {
      enabled: false,
      mode: 'client',
      target: normalizeTarget(raw.target),
      streaming: raw.streaming ?? false,
      hydrateOnIdle: raw.hydrateOnIdle ?? false,
    }
  }

  let mode = parseRendererMode(raw.mode, ssr, fallbackEnabled)
  let target = normalizeTarget(raw.target)

  if (raw.mode && LEGACY_RUNTIME_MODES.has(String(raw.mode))) {
    mode = 'server'
    target = String(raw.mode) === 'bun' ? 'bun' : 'node'
  }

  if (raw.target) {
    target = normalizeTarget(raw.target)
  }

  const enabled = mode !== 'client'

  return {
    enabled,
    mode,
    target,
    streaming: raw.streaming ?? mode === 'server',
    hydrateOnIdle: raw.hydrateOnIdle ?? false,
  }
}

function parseRendererMode(
  mode: VisuSsrConfig['mode'] | undefined,
  ssr: boolean | VisuSsrConfig | undefined,
  fallbackEnabled: boolean,
): VisuSsrRendererMode {
  if (mode === 'server' || mode === 'client' || mode === 'static') return mode
  if (ssr === true || (ssr === undefined && fallbackEnabled)) return 'server'
  if (typeof ssr === 'object' && ssr !== null) return 'server'
  return 'client'
}

function normalizeTarget(target?: VisuSsrConfig['target']): VisuSsrRuntimeTarget {
  if (target === 'bun' || target === 'deno') return target
  return 'node'
}

/** Dev SSR in-process (`createSsrDevServer`). */
export function usesSsrDevServer(ssr: ResolvedSsrConfig): boolean {
  return ssr.enabled && (ssr.mode === 'server' || ssr.mode === 'static')
}

/** Bundle serveur + compilation Vue SSR. */
export function shouldBuildServerBundle(ssr: ResolvedSsrConfig): boolean {
  return ssr.enabled && (ssr.mode === 'server' || ssr.mode === 'static')
}

export function resolveSsrEsbuildPlatform(
  target: VisuSsrRuntimeTarget,
): 'node' | 'neutral' {
  return target === 'node' ? 'node' : 'neutral'
}
