import type { BuildContext } from '../core/build-context.js'
import { getDefaultEntries } from './entry-scanner.js'

export function buildGraph(ctx: BuildContext): void {
  ctx.graph.clear()
  for (const entry of getDefaultEntries(ctx.config)) {
    ctx.graph.addEntry(entry, entry, entry.endsWith('.vue') ? 'vue' : 'ts')
  }
}
