import { defineConfig } from 'visujs'

export default defineConfig({
  // =========================================
  // GENERAL
  // =========================================

  // =========================================
  // RUNTIME SSR
  // =========================================
  ssr: {
    mode: "server",
    target: 'node',
  },

  dev: {
    port: 3000,
    host: 'localhost',
    open: false,
    // open: true,
    // open: 'http://monsite.fr',
    // open: '/about',
    // https: {
    //   key: './certs/localhost-key.pem',
    //   cert: './certs/localhost-cert.pem',
    // },
    // ou avec readFileSync :
    // https: {
    //   key: fs.readFileSync(path.join(__dirname, 'localhost-key.pem')),
    //   cert: fs.readFileSync(path.join(__dirname, 'localhost-cert.pem')),
    // },
  },

  // =========================================
  // ALIAS / RESOLUTION
  // =========================================
  alias: {
    '@': '/app',
    '~': '/app',
    '#': '/.visujs',
  },

  extensions: ['.ts', '.js', '.vue'],

  // =========================================
  // PAGES (file-based routing)
  // =========================================
  pages: {
    dir: 'pages',
    extensions: ['.vue'],
    caseSensitive: false,
    trailingSlash: false,
  },

  // =========================================
  // COMPONENTS AUTO IMPORT
  // =========================================
  components: {
    dirs: ['components'],
    deep: true,
    extensions: ['.vue'],
    global: true,
  },

  // =========================================
  // AUTO IMPORT SYSTEM (Nuxt-like)
  // =========================================
  autoImports: {
    vue: true,
    composables: true,
    stores: true,
    utils: false,
  },

  // =========================================
  // BUILD
  // =========================================
  build: {
    outDir: 'dist',
    minify: true,
    sourcemap: false,

    client: {
      target: 'browser',
      format: 'esm',
    },

    server: {
      target: 'node',
      format: 'esm',
    },

    splitChunks: true,
    treeshake: true,
  },

  // =========================================
  // BUNDLER (internal engine)
  // =========================================
  bundler: {
    cache: true,
    parallel: true,
    sourceMaps: true,
    optimizeDeps: true,
  },

  // =========================================
  // TRANSFORMS PIPELINE
  // =========================================
  transform: {
    typescript: true,
    vue: true,
    env: true,
    autoImports: true,
    ssr: true,
  },

  // =========================================
  // PLUGINS SYSTEM
  // =========================================
  plugins: [
    // "visujs-plugin-vue",
    // "visujs-plugin-pinia"
  ],

  // =========================================
  // ROUTER
  // =========================================
  router: {
    mode: 'file',
    base: '/',
    dynamicParams: true,
  },

  // =========================================
  // CACHE
  // =========================================
  cache: {
    enabled: true,
    dir: '.visujs/cache',
    strategy: 'content-hash',
  },

  // =========================================
  // LOGGING / DEBUG
  // =========================================
  debug: {
    enabled: false,
    verbose: false,
    graph: false,
    transform: false,
  },
})
