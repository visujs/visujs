import type { Plugin } from '../types/plugin.js'

export class PluginRegistry {
  private plugins: Plugin[] = []

  register(plugin: Plugin): void {
    if (this.plugins.some((p) => p.name === plugin.name)) return
    this.plugins.push(plugin)
  }

  all(): Plugin[] {
    return [...this.plugins]
  }
}
