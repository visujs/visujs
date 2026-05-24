import { usesSsrDevServer } from '../core/resolve-ssr-config.js'
import type { ResolvedConfig, VisujsDevServer } from '../types/build.js'
import { createSsrDevServer } from './ssr-dev-server.js'
import { createStaticDevServer } from './static-dev-server.js'

export async function createServer(config: ResolvedConfig): Promise<VisujsDevServer> {
  if (config.vue.enabled && usesSsrDevServer(config.visu.ssr)) {
    return createSsrDevServer(config)
  }
  return createStaticDevServer(config)
}
