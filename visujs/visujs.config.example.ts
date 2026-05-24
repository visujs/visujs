import { defineVisuConfig } from 'visujs'

export default defineVisuConfig({
  rootDir: './',
  srcDir: 'app',
  publicDir: 'public',
  ssr: { mode: 'node', streaming: true },
  dev: {
    port: 3000,
    host: 'localhost',
    open: true,
    hmr: { protocol: 'ws' },
  },
  alias: { '@': '/app', '#': '/.visujs' },
  build: { outDir: 'dist', minify: true },
  cache: { dir: '.visujs/cache' },
})
