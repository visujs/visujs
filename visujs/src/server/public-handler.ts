import fs from 'node:fs'
import path from 'node:path'
import type { ResolvedConfig } from '../types/build.js'
import { fileExists } from '../utils/fs.js'
import { contentType } from './dev-modules.js'

export async function tryServePublic(
  pathname: string,
  config: ResolvedConfig,
): Promise<{ data: Buffer; type: string } | null> {
  const publicDir = config.vue.publicDir
  if (!(await fileExists(publicDir))) return null

  const safePath = pathname.replace(/^\//, '').replace(/\.\./g, '')
  if (!safePath) {
    const indexPath = path.join(publicDir, 'index.html')
    if (await fileExists(indexPath)) {
      const data = await fs.promises.readFile(indexPath)
      return { data, type: 'text/html; charset=utf-8' }
    }
    return null
  }

  const filePath = path.join(publicDir, safePath)
  if (!(await fileExists(filePath))) return null

  const stat = await fs.promises.stat(filePath)
  if (!stat.isFile()) return null

  const data = await fs.promises.readFile(filePath)
  return { data, type: contentType(filePath) }
}
