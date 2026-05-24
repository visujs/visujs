import fs from 'node:fs'
import path from 'node:path'
import type * as esbuild from 'esbuild'
import type { PluginContext } from '../../types/plugin.js'
import { compileVueSFC } from '../../sfc/vue-compiler.js'
import { resolveVisujsAppModule } from '../../utils/visujs-resolve.js'
import { vuePlugin } from './vue-plugin.js'

export function createVisujsEsbuildPlugin(
  ctx: PluginContext,
  options: { ssr?: boolean } = {},
): esbuild.Plugin {
  const vue = vuePlugin()
  const ssr = options.ssr ?? false

  return {
    name: 'visujs-esbuild',
    setup(build) {
      build.onResolve({ filter: /\.vue$/ }, async (args) => {
        const resolved = await vue.resolveId?.(args.path, args.importer, ctx)
        return resolved ? { path: resolved } : undefined
      })

      build.onLoad({ filter: /\.vue$/ }, async (args) => {
        const code = await fs.promises.readFile(args.path, 'utf-8')
        const compiled = await compileVueSFC(code, { filename: args.path, ssr })
        return { contents: compiled, loader: 'ts' }
      })

      build.onResolve({ filter: /^\/\.visujs\// }, (args) => ({
        path: path.join(ctx.config.vue.visujsDir, args.path.replace('/.visujs/', '')),
      }))

      build.onResolve({ filter: /^\/@visujs\// }, (args) => {
        const name = args.path.replace('/@visujs/', '')
        const map: Record<string, string> = {
          'entry-client': 'entry-client.ts',
          'entry-server': 'entry-server.ts',
        }
        const file = map[name]
        return file ? { path: path.join(ctx.config.vue.visujsDir, file) } : undefined
      })

      build.onResolve({ filter: /^visujs\/app/ }, (args) => {
        const file = resolveVisujsAppModule(args.path)
        return file ? { path: file } : undefined
      })

      build.onResolve({ filter: /^\// }, (args) => {
        const candidate = path.join(ctx.config.root, args.path.replace(/^\//, ''))
        if (fs.existsSync(candidate)) return { path: candidate }
        return undefined
      })
    },
  }
}
