import { setGlobalContext } from '../context.js'
import { buildVue } from '../output/vue-build.js'
import { buildStatic } from '../output/static-build.js'
import type { ResolvedConfig } from '../types/build.js'
import { BuildContext } from './build-context.js'
import { runBuildPipeline } from './pipeline.js'

export async function build(config: ResolvedConfig): Promise<void> {
  const ctx = new BuildContext(config)
  setGlobalContext(ctx)
  await runBuildPipeline(ctx)
  if (config.vue.enabled) {
    await buildVue(config)
  } else {
    await buildStatic(config)
  }
}
