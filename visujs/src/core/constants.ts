export const CONFIG_NAMES = [
  'visujs.config.ts',
  'visujs.config.mts',
  'visujs.config.js',
  'visujs.config.mjs',
  'visujs.config.cjs',
  'visu.config.ts',
  'visu.config.js',
] as const

export const CACHE_DIR = '.visujs'
export const VISUJS_VIRTUAL_PREFIX = '/@visujs/'
export const HMR_PATH = '/'
/** Port HTTP par défaut en `visujs dev` (Nuxt-like). */
export const DEFAULT_DEV_PORT = 3000
export const DEFAULT_PREVIEW_PORT = 4173
