import type { Plugin } from '../../types/plugin.js'

/** TS handling is built into transform pipeline; plugin reserved for extensions */
export function tsPlugin(): Plugin {
  return { name: 'visujs:ts' }
}
