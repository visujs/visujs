import { DEFAULT_DEV_PORT, DEFAULT_PREVIEW_PORT, HMR_PATH } from './constants.js'
import type { UserConfig } from '../types/build.js'
import type { ResolvedHmrConfig } from '../types/visu-config.js'
import type { VisuDevConfig } from '../types/visu-config.js'

function coercePort(value: unknown): number | undefined {
  if (value == null || value === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

/** Port HTTP : `dev.port` (visujs.config) > `server.port` (legacy / CLI) > défaut. */
export function resolveDevServerPort(
  merged: UserConfig,
  command: 'serve' | 'build' | 'preview',
): number {
  const visuDev = merged._visuDev ?? merged.server
  const fromDev = coercePort(visuDev?.port)
  const fromServer = coercePort(merged.server?.port)
  const defaultPort =
    command === 'preview' ? DEFAULT_PREVIEW_PORT : DEFAULT_DEV_PORT
  return fromDev ?? fromServer ?? defaultPort
}

export function resolveHmrConfig(
  dev: VisuDevConfig | undefined,
  serverPort: number,
  httpsEnabled = false,
): ResolvedHmrConfig {
  if (dev?.hmr === false) {
    return {
      enabled: false,
      clientHost: null,
      protocol: 'ws',
      port: serverPort,
      path: HMR_PATH,
    }
  }

  const hmr =
    typeof dev?.hmr === 'object' ? dev.hmr : dev?.hmr === true ? {} : {}

  return {
    enabled: true,
    clientHost: hmr.host ?? null,
    protocol: hmr.protocol ?? (httpsEnabled ? 'wss' : 'ws'),
    port: hmr.port ?? serverPort,
    path: HMR_PATH,
  }
}

export function isHmrEnabled(hmr: ResolvedHmrConfig): boolean {
  return hmr.enabled
}
