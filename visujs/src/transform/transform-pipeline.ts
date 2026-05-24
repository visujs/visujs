import type { PluginContext } from '../types/plugin.js'
import { rewriteImports } from '../resolver/import-parser.js'
import { transformModule } from './ts-transformer.js'

export async function runTransformPipeline(
  code: string,
  id: string,
  ctx: PluginContext,
): Promise<string> {
  const transformed = await transformModule(code, id, ctx)
  return rewriteImports(transformed.code, id, ctx)
}
