import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import colors from 'picocolors'
import { renderUnicodeCompact } from 'uqr'
import type { ResolvedConfig } from '../types/build.js'
import { resolveServerProtocol } from './server.js'

const require = createRequire(import.meta.url)
const PKG_JSON = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../package.json')

/** Indentation QR alignée sur listhen / Nuxt (`" ".repeat(14)`). */
const QR_INDENT = ' '.repeat(14)

const BANNER_WIDTH = 70

export interface PrintDevBannerOptions {
  mode?: 'dev' | 'preview'
}

function readPackageVersion(): string {
  try {
    const raw = fs.readFileSync(PKG_JSON, 'utf-8')
    return (JSON.parse(raw) as { version?: string }).version ?? '0.2.0'
  } catch {
    return '0.2.0'
  }
}

function formatClock(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

function formatNodeVersion(): string {
  return process.version.replace(/^v/, '')
}

function resolveVueVersion(projectRoot: string): string {
  try {
    const pkgPath = require.resolve('vue/package.json', { paths: [projectRoot] })
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as { version?: string }
    return pkg.version ?? '3.x'
  } catch {
    return '3.x'
  }
}

/** True when --host or listen address exposes the server on the LAN. */
export function isNetworkExposed(config: ResolvedConfig, listenHost: string): boolean {
  const host = config.server.host
  if (host === true) return true
  if (host === '0.0.0.0' || host === '::') return true
  return listenHost === '0.0.0.0' || listenHost === '::'
}

function getNetworkUrl(
  port: number,
  base: string,
  protocol: 'http' | 'https',
): string | undefined {
  const interfaces = os.networkInterfaces()
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue
    for (const entry of entries) {
      if (entry.family !== 'IPv4' || entry.internal) continue
      return `${protocol}://${entry.address}:${port}${base}/`
    }
  }
  return undefined
}

/** QR terminal carré — même rendu que Nuxt (unjs/uqr + listhen). */
function renderNuxtQrCode(url: string): string[] {
  const block = renderUnicodeCompact(url, {
    ecc: 'L',
    border: 1,
  })
  return block.split('\n').map((line) => QR_INDENT + line)
}

function printHeader(config: ResolvedConfig, options: PrintDevBannerOptions): void {
  const version = readPackageVersion()
  const nodeVersion = formatNodeVersion()
  const vueVersion = resolveVueVersion(config.root)
  const clock = formatClock()
  const pad = Math.max(1, BANNER_WIDTH - clock.length - 1)
  const label = options.mode === 'preview' ? 'Preview' : 'Dev'

  console.log('')
  console.log(colors.dim(`│${' '.repeat(pad)}${clock}`))
  console.log(
    `${colors.green('●')}  ${colors.bold('VisuJS')} ${colors.cyan(version)} ${colors.dim(`(Node ${nodeVersion}, Vue ${vueVersion})`)} ${colors.dim(label)}`,
  )
}

export async function printDevBanner(
  config: ResolvedConfig,
  port: number,
  listenHost: string,
  options: PrintDevBannerOptions = {},
): Promise<void> {
  const exposeNetwork = isNetworkExposed(config, listenHost)
  const localHost =
    exposeNetwork || listenHost === '0.0.0.0' || listenHost === '::'
      ? 'localhost'
      : listenHost

  const base = config.base === '/' ? '' : config.base.replace(/\/$/, '')
  const protocol = resolveServerProtocol(config)
  const localUrl = `${protocol}://${localHost}:${port}${base}/`
  const networkUrl = exposeNetwork ? getNetworkUrl(port, base, protocol) : undefined

  printHeader(config, options)

  if (exposeNetwork && networkUrl) {
    try {
      console.log('')
      for (const line of renderNuxtQrCode(networkUrl)) {
        console.log(line)
      }
      console.log('')
    } catch {
      console.log('')
    }
  }

  const formatLine = (type: string, url: string, suffix = '') => {
    const label = `${type}:`.padEnd(8, ' ')
    console.log(
      `  ${colors.green('➜')} ${colors.bold(label)}${colors.cyan(url)}${suffix}`,
    )
  }

  formatLine('Local', localUrl)

  if (exposeNetwork && networkUrl) {
    formatLine('Network', networkUrl, colors.gray(' [QR code]'))
  }

  console.log('')
}
