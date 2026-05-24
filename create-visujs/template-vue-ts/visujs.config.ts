import { defineConfig } from 'visujs'

export default defineConfig({
  ssr: {
    mode: 'server',
    target: 'node',
  },
  dev: {
    port: 3000,
    host: 'localhost',
    open: false,
  },
  alias: {
    '@': '/app',
    '~': '/app',
    '#': '/.visujs',
  },
})
