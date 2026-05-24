import fs from 'node:fs'
import path from 'node:path'
import colors from 'picocolors'
import type { PluginContext } from '../types/plugin.js'
import type { ResolvedConfig } from '../types/build.js'
import { fileExists } from '../utils/fs.js'
import { buildProduction } from '../transform/ts-transformer.js'
import { copyDir } from './bundle-writer.js'

function findScriptEntry(html: string, root: string): string | null {
  const match = html.match(/<script\s+[^>]*src=["']([^"']+)["']/i)
  if (!match) return null
  const src = match[1]
  if (src.startsWith('http')) return null
  return path.resolve(root, src.replace(/^\//, ''))
}

export async function buildStatic(config: ResolvedConfig): Promise<void> {
  const ctx: PluginContext = { config, root: config.root }
  const outDir = path.resolve(config.root, config.build.outDir)
  const indexPath = path.join(config.root, config.index)

  if (!(await fileExists(indexPath))) {
    throw new Error(`index.html not found at ${indexPath}`)
  }

  if (config.build.emptyOutDir && (await fileExists(outDir))) {
    await fs.promises.rm(outDir, { recursive: true, force: true })
  }
  await fs.promises.mkdir(outDir, { recursive: true })

  const html = await fs.promises.readFile(indexPath, 'utf-8')
  const entry = findScriptEntry(html, config.root)
  if (!entry) throw new Error('No <script src="..."> entry found in index.html')

  await buildProduction(entry, outDir, ctx)

  const builtHtml = html.replace(
    /<script\s+([^>]*?)src=["']([^"']+)["']([^>]*)>/i,
    `<script type="module" src="/${config.build.assetsDir}/index.js">`,
  )
  await fs.promises.writeFile(path.join(outDir, 'index.html'), builtHtml, 'utf-8')

  if (await fileExists(config.vue.publicDir)) {
    await copyDir(config.vue.publicDir, outDir)
  }

  console.log(`\n  ${colors.green('✓ visujs built')} ${colors.dim(outDir)}\n`)
}
