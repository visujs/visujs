import path from 'node:path'
import type { ResolvedConfig } from '../types/build.js'

export function getDefaultEntries(config: ResolvedConfig): string[] {
  const entries: string[] = []
  if (config.vue.enabled) {
    entries.push(path.join(config.vue.visujsDir, 'entry-client.ts'))
    entries.push(path.join(config.vue.visujsDir, 'entry-server.ts'))
  } else {
    entries.push(path.join(config.root, config.index))
  }
  return entries
}
