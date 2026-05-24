import type { BuildContext } from './build-context.js'
import { buildGraph } from '../graph/graph-builder.js'
import { generateVisujsFiles } from '../runtime/codegen.js'

export async function runBuildPipeline(ctx: BuildContext): Promise<void> {
  await ctx.lifecycle.emit('beforeBuild')
  if (ctx.config.vue.enabled) {
    await generateVisujsFiles(ctx.config)
  }
  buildGraph(ctx)
  await ctx.lifecycle.emit('afterBuild')
}

export async function runDevPipeline(ctx: BuildContext): Promise<void> {
  await ctx.lifecycle.emit('beforeDev')
  if (ctx.config.vue.enabled) {
    await generateVisujsFiles(ctx.config)
  }
  buildGraph(ctx)
  await ctx.lifecycle.emit('afterDev')
}
