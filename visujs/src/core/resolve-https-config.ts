import fs from 'node:fs'
import path from 'node:path'
import type https from 'node:https'
import type { VisuDevConfig, VisuHttpsConfig } from '../types/visu-config.js'

function loadTlsMaterial(value: string | Buffer, root: string): Buffer | string {
  if (Buffer.isBuffer(value)) return value
  if (value.includes('-----BEGIN')) return value
  const file = path.isAbsolute(value) ? value : path.resolve(root, value)
  if (!fs.existsSync(file)) {
    throw new Error(`[visujs] Fichier TLS introuvable: ${file}`)
  }
  return fs.readFileSync(file)
}

export function isDevHttpsEnabled(https: VisuDevConfig['https']): boolean {
  if (!https) return false
  if (https === true) return true
  return typeof https === 'object'
}

export function resolveHttpsTls(
  root: string,
  https: VisuDevConfig['https'],
): { https: boolean; tls?: https.ServerOptions } {
  if (!https) return { https: false }

  if (https === true) {
    throw new Error(
      '[visujs] dev.https: true nécessite dev.https.key et dev.https.cert (chemins ou contenu PEM).',
    )
  }

  const { key, cert, passphrase } = https as VisuHttpsConfig
  if (key == null || cert == null) {
    throw new Error(
      '[visujs] dev.https requiert les propriétés key et cert (string chemin, PEM, ou Buffer).',
    )
  }

  const tls: https.ServerOptions = {
    key: loadTlsMaterial(key, root),
    cert: loadTlsMaterial(cert, root),
  }
  if (passphrase) tls.passphrase = passphrase

  return { https: true, tls }
}
