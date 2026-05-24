import fs from 'node:fs'
import path from 'node:path'
import esbuild from 'esbuild'
import colors from 'picocolors'
import type { PluginContext } from '../types/plugin.js'
import type { ResolvedConfig } from '../types/build.js'
import { generateVisujsFiles } from '../runtime/codegen.js'
import { createVisujsEsbuildPlugin } from '../plugin/builtins/esbuild-vue-plugin.js'
import { copyDir } from './bundle-writer.js'
import { generateSsrServerEntry } from './ssr-server-entry.js'
import {
  resolveSsrEsbuildPlatform,
  shouldBuildServerBundle,
} from '../core/resolve-ssr-config.js'
import { getEsbuildAliases } from '../utils/alias.js'
import { prerenderStaticRoutes } from './static-prerender.js'

export async function buildVue(config: ResolvedConfig): Promise<void> {
  const ctx: PluginContext = { config, root: config.root }
  const outDir = path.resolve(config.root, config.build.outDir)
  const clientOut = path.join(outDir, 'client')
  const serverOut = path.join(outDir, 'server')
  const ssr = config.visu.ssr
  const buildServer = shouldBuildServerBundle(ssr)

  await generateVisujsFiles(config)

  if (config.build.emptyOutDir && fs.existsSync(outDir)) {
    await fs.promises.rm(outDir, { recursive: true, force: true })
  }

  await fs.promises.mkdir(clientOut, { recursive: true })
  if (buildServer) {
    await fs.promises.mkdir(serverOut, { recursive: true })
  }

  const esbuildOpts = config.esbuild
  const target = config.build.target
  const targets = Array.isArray(target) ? target : [target]
  const vueEsbuildClientPlugin = createVisujsEsbuildPlugin(ctx, { ssr: false })
  const vueEsbuildServerPlugin = createVisujsEsbuildPlugin(ctx, { ssr: true })

  await esbuild.build({
    entryPoints: [path.join(config.vue.visujsDir, 'entry-client.ts')],
    outfile: path.join(clientOut, config.build.assetsDir, 'entry.js'),
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: targets,
    minify: config.build.minify,
    sourcemap: config.build.sourcemap === true,
    alias: getEsbuildAliases(config, { client: true }),
    define: {
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      'import.meta.env.SSR': 'false',
      'import.meta.env.BASE_URL': '"/"',
      ...esbuildOpts.define,
    },
    jsx: esbuildOpts.jsx ?? 'automatic',
    plugins: [vueEsbuildClientPlugin],
    logLevel: 'info',
  })

  if (buildServer) {
    const serverPlatform = resolveSsrEsbuildPlatform(ssr.target)

    await esbuild.build({
      entryPoints: [path.join(config.vue.visujsDir, 'entry-server.ts')],
      outfile: path.join(serverOut, 'render.mjs'),
      bundle: true,
      format: 'esm',
      platform: serverPlatform,
      target: ssr.target === 'node' ? ['node18'] : ['es2020'],
      minify: config.build.minify,
      packages: 'external',
      alias: getEsbuildAliases(config, { client: false }),
      define: {
        __VUE_OPTIONS_API__: 'true',
        __VUE_PROD_DEVTOOLS__: 'false',
        'import.meta.env.SSR': 'true',
        'import.meta.env.BASE_URL': '"/"',
        ...esbuildOpts.define,
      },
      plugins: [vueEsbuildServerPlugin],
      logLevel: 'info',
    })
  }

  const template = await fs.promises.readFile(
    path.join(config.vue.visujsDir, 'index.html'),
    'utf-8',
  )

  const html = template
    .replace('<!--visujs-html-->', buildServer ? '<!--visujs-html-->' : '<div id="app"></div>')
    .replace(
      'src="/@visujs/entry-client"',
      `src="/${config.build.assetsDir}/entry.js"`,
    )

  await fs.promises.writeFile(path.join(clientOut, 'index.html'), html, 'utf-8')

  if (buildServer) {
    await fs.promises.writeFile(
      path.join(serverOut, 'index.mjs'),
      generateSsrServerEntry(config.build.assetsDir),
      'utf-8',
    )
  }

  if (ssr.mode === 'static' && buildServer) {
    await prerenderStaticRoutes(config, clientOut, path.join(serverOut, 'render.mjs'))
  }

  if (fs.existsSync(config.vue.publicDir)) {
    await copyDir(config.vue.publicDir, clientOut)
  }

  const modeLabel =
    ssr.mode === 'client'
      ? 'CSR'
      : ssr.mode === 'static'
        ? `SSG (${ssr.target})`
        : `SSR (${ssr.target})`

  console.log(
    `\n  ${colors.green('✓ visujs build')} ${colors.dim(outDir)}\n` +
      `  ${colors.dim('Client:')} ${clientOut}\n` +
      (buildServer
        ? `  ${colors.dim(modeLabel + ':')} ${path.join(serverOut, 'render.mjs')}\n`
        : ''),
  )
}
