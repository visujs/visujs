import path from 'node:path'
import type { ResolvedConfig } from '../types/build.js'

export function resolveAliasPath(root: string, value: string): string {
  if (value.startsWith('/')) {
    return path.normalize(path.join(root, value.slice(1)))
  }
  return path.normalize(path.resolve(root, value))
}

export interface EsbuildAliasOptions {
  /** Browser client bundle — alias vue to the ESM bundler build. */
  client?: boolean
}

export function getEsbuildAliases(
  config: ResolvedConfig,
  options: EsbuildAliasOptions = {},
): Record<string, string> {
  const aliases: Record<string, string> = {}

  // Ne pas aliaser `vue` pour le bundle SSR Node : ça casse `vue/server-renderer`.
  if (options.client) {
    aliases.vue = 'vue/dist/vue.esm-bundler.js'
  }

  for (const [key, value] of Object.entries(config.visu.alias)) {
    aliases[key] = resolveAliasPath(config.root, value)
  }

  return aliases
}
