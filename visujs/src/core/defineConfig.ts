import type { UserConfig } from '../types/build.js'
import type { VisuUserConfig } from '../types/visu-config.js'

export function defineConfig(config: UserConfig | VisuUserConfig): UserConfig | VisuUserConfig {
  return config
}

export default defineConfig
