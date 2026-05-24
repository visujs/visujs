import colors from 'picocolors'
import type { ResolvedConfig } from '../types/build.js'

export function warnIfPortChanged(requested: number, actual: number, strict: boolean): void {
  if (actual === requested || strict) return
  console.warn(
    colors.yellow(
      `\n  Port ${requested} is already in use — serving on ${actual} instead (set dev.strictPort: true to fail).\n`,
    ),
  )
}

export function openBrowser(url: string): void {
  const { platform } = process
  const cmd =
    platform === 'darwin' ? 'open' : platform === 'win32' ? 'start' : 'xdg-open'
  import('node:child_process').then(({ exec }) => {
    exec(`${cmd} ${JSON.stringify(url)}`)
  })
}

export function resolveServerProtocol(config: ResolvedConfig): 'http' | 'https' {
  return config.server.https ? 'https' : 'http'
}

export function resolveServerUrl(config: ResolvedConfig, port: number): string {
  const host = config.server.host === true ? 'localhost' : String(config.server.host)
  const hostname = host === '0.0.0.0' || host === '::' ? 'localhost' : host
  const base = config.base === '/' ? '' : config.base.replace(/\/$/, '')
  const protocol = resolveServerProtocol(config)
  return `${protocol}://${hostname}:${port}${base}/`
}

/**
 * URL à ouvrir au démarrage :
 * - `false` / omis → rien
 * - `true` → URL locale du serveur
 * - `http(s)://…` → URL absolue
 * - `/chemin` → URL locale + chemin
 */
export function resolveOpenTarget(
  localUrl: string,
  open: boolean | string | undefined,
): string | null {
  if (open === undefined || open === false) return null
  if (open === true) return localUrl

  const value = String(open).trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value)) return value

  const base = localUrl.replace(/\/$/, '')
  const path = value.startsWith('/') ? value : `/${value}`
  return `${base}${path}`
}
