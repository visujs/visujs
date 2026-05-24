import path from 'node:path'
import esbuild from 'esbuild'
import type { PluginContext } from '../types/plugin.js'
import { stripQuery } from '../utils/path.js'

const JS_RE = /\.(tsx?|jsx?|mjs)$/
const CSS_RE = /\.css$/

function loaderFor(filePath: string): esbuild.Loader {
  const ext = path.extname(filePath)
  const map: Record<string, esbuild.Loader> = {
    '.ts': 'ts',
    '.tsx': 'tsx',
    '.js': 'js',
    '.jsx': 'jsx',
    '.mjs': 'js',
    '.json': 'json',
    '.css': 'css',
  }
  return map[ext] ?? 'js'
}

export async function transformModule(
  code: string,
  id: string,
  ctx: PluginContext,
): Promise<{ code: string; map?: string }> {
  const filePath = id.startsWith('/@fs/') ? id.slice('/@fs/'.length) : path.join(ctx.root, stripQuery(id).replace(/^\//, ''))

  for (const plugin of ctx.config.plugins) {
    if (!plugin.transform) continue
    const result = await plugin.transform(code, filePath, ctx)
    if (result) {
      code = result.code
      if (result.map) return result as { code: string; map: string }
    }
  }

  const clean = stripQuery(id)

  if (CSS_RE.test(clean)) {
    return {
      code: `const css = ${JSON.stringify(code)};\n` +
        `const style = document.createElement('style');\n` +
        `style.textContent = css;\n` +
        `document.head.appendChild(style);\n` +
        `export default css;\n`,
    }
  }

  if (!JS_RE.test(clean) && !clean.endsWith('.json')) {
    return { code }
  }

  const esbuildOpts = ctx.config.esbuild
  const result = await esbuild.transform(code, {
    loader: loaderFor(filePath),
    format: 'esm',
    sourcemap: 'inline',
    target: 'esnext',
    jsx: esbuildOpts.jsx ?? 'automatic',
    jsxImportSource: esbuildOpts.jsxImportSource,
    define: esbuildOpts.define,
    sourcefile: filePath,
  })

  return { code: result.code, map: result.map }
}

export async function buildProduction(
  entry: string,
  outdir: string,
  ctx: PluginContext,
): Promise<void> {
  const esbuildOpts = ctx.config.esbuild
  const target = ctx.config.build.target
  const targets = Array.isArray(target) ? target : [target]
  const assetsDir = ctx.config.build.assetsDir

  await esbuild.build({
    entryPoints: [entry],
    outfile: path.join(outdir, assetsDir, 'index.js'),
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: targets,
    minify: ctx.config.build.minify,
    sourcemap: ctx.config.build.sourcemap === true,
    assetNames: `${assetsDir}/[name]-[hash]`,
    chunkNames: `${assetsDir}/[name]-[hash]`,
    define: esbuildOpts.define,
    jsx: esbuildOpts.jsx ?? 'automatic',
    jsxImportSource: esbuildOpts.jsxImportSource,
    logLevel: 'info',
  })
}
