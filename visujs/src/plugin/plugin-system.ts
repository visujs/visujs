import type { Plugin } from '../types/plugin.js'
import { PluginRegistry } from './registry.js'

export class PluginSystem {
  private registry = new PluginRegistry()

  use(plugin: Plugin): void {
    this.registry.register(plugin)
  }

  getAll(): Plugin[] {
    return this.registry.all()
  }
}
