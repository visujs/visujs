import path from 'node:path'
import { VISUJS_VIRTUAL_PREFIX } from '../../core/constants.js'
import type { Plugin } from '../../types/plugin.js'
import { compileVueSFC } from '../../sfc/vue-compiler.js'
import { getVisujsDir, hasVueProject, resolveAppPaths } from '../../fs/app-paths.js'
import { generateVisujsFiles } from '../../runtime/codegen.js'
import { resolveVisujsAppModule } from '../../utils/visujs-resolve.js'

export function vuePlugin(): Plugin {
  return {
    name: 'visujs:vue',

    async configureServer(ctx) {
      if (!ctx.config.vue.enabled) return
      await generateVisujsFiles(ctx.config)
    },

    async resolveId(id, _importer, ctx) {
      if (!ctx.config.vue.enabled) return null

      const visujsApp = resolveVisujsAppModule(id)
      if (visujsApp) return visujsApp

      if (id.startsWith(VISUJS_VIRTUAL_PREFIX)) {
        const name = id.slice(VISUJS_VIRTUAL_PREFIX.length)
        const map: Record<string, string> = {
          'entry-client': 'entry-client.ts',
          'entry-server': 'entry-server.ts',
          routes: 'routes.ts',
          'create-app': 'create-app.ts',
        }
        const file = map[name]
        if (file) return path.join(getVisujsDir(ctx.root), file)
      }

      if (id.startsWith('/.visujs/')) {
        return path.join(getVisujsDir(ctx.root), id.slice('/.visujs/'.length))
      }

      return null
    },

    async transform(code, id, _ctx) {
      if (!id.endsWith('.vue')) return null

      const compiled = await compileVueSFC(code, {
        filename: id,
        ssr: false,
      })

      return { code: compiled }
    },
  }
}

export async function detectVue(
  root: string,
  vue?: boolean | import('../../types/build.js').VueOptions,
): Promise<boolean> {
  if (vue === true) return true
  if (vue === false) return false
  if (vue && typeof vue === 'object' && vue.enabled === true) return true
  if (vue && typeof vue === 'object' && vue.enabled === false) return false
  return hasVueProject(root, vue)
}

export function resolveVueConfig(
  root: string,
  enabled: boolean,
  vue?: boolean | import('../../types/build.js').VueOptions,
): import('../../types/build.js').ResolvedVueConfig {
  const opts = typeof vue === 'object' ? vue : {}
  const paths = resolveAppPaths(root, vue)
  const ssr = opts.ssr ?? true

  return {
    enabled,
    ssr: enabled ? ssr : false,
    appDir: paths.appDir,
    publicDir: paths.publicDir,
    pagesDir: paths.pagesDir,
    appFile: paths.appFile,
    errorFile: paths.errorFile,
    appImport: paths.appImport,
    errorImport: paths.errorImport,
    visujsDir: getVisujsDir(root),
  }
}
