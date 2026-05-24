# visujs

**visujs** — framework Vue 3 avec **SSR natif**, conventions type [Nuxt](https://nuxt.com).

## Structure projet (Nuxt)

```
mon-projet/
├── visujs.config.ts
├── app/
│   ├── app.vue          # shell de l'application
│   ├── error.vue        # page d'erreur globale
│   └── pages/           # routing fichier
│       ├── index.vue    # /
│       └── about.vue    # /about
└── public/              # fichiers statiques (servis à /)
    └── robots.txt
```

## Démarrage rapide

```bash
npm create visujs@latest mon-app
cd mon-app
npm install
npm run dev
```

Équivalent avec pnpm : `pnpm create visujs mon-app`

## Installation (projet existant)

## Configuration

```ts
// visujs.config.ts
import { defineVisuConfig } from 'visujs'

export default defineVisuConfig({
  rootDir: './',
  srcDir: 'app',
  publicDir: 'public',
  ssr: { mode: 'server', target: 'node' },
  dev: { port: 3000, host: 'localhost' },
  alias: { '@': '/app', '#': '/.visujs' },
  build: { outDir: 'dist', minify: true },
})
```

`defineConfig({ vue, server, build })` reste supporté pour la config plate legacy.

### Dev & HMR

```ts
dev: {
  port: 3000,
  host: 'localhost',
  open: false,       // true = URL locale | 'http://…' | '/about'
  https: {
    key: './certs/localhost-key.pem', // ou Buffer / readFileSync
    cert: './certs/localhost-cert.pem',
  },

  // Désactiver le hot-reload WebSocket
  // hmr: false,

  // Ou configurer le client HMR (sinon = host/port de la page)
  hmr: {
    host: 'monsite.fr',
    protocol: 'ws', // ws | wss (défaut: ws, ou wss si dev.https)
    port: 3000,     // défaut: dev.port
  },
}
```

## Routing (`VisuLink` / `VisuView`)

Comme Nuxt (`NuxtLink` / `NuxtPage`), visujs enregistre globalement dans `app.vue` :

- **`VisuLink`** — enveloppe `RouterLink` (navigation SPA sans rechargement) ; liens externes en `<a href>` classique
- **`VisuView`** — affiche la page courante (`RouterView` + `Suspense` pour les pages async)

```vue
<template>
  <nav>
    <VisuLink to="/">Accueil</VisuLink>
    <VisuLink href="https://example.com" target="_blank">Site</VisuLink>
  </nav>
  <VisuView />
</template>
```

Import explicite si besoin : `import { VisuLink, VisuView } from 'visujs/app'`.

## SSR

```ts
ssr: {
  mode: 'server',  // 'server' | 'client' | 'static'
  target: 'node',  // 'node' | 'bun' | 'deno'
},
// ssr: false,     // CSR uniquement
```

| Config | Dev | Build |
|--------|-----|-------|
| `ssr: false` ou `mode: 'client'` | SPA (CSR) | Client seulement |
| `mode: 'server'` | SSR live | Client + serveur |
| `mode: 'static'` | SSR live | SSG (HTML pré-générés) |

## Fetch côté serveur

`fetchServer()` exécute une requête **uniquement pendant le SSR**, sérialise le résultat dans le HTML, puis hydrate côté client (comme `useFetch` / `useAsyncData` de Nuxt).

```vue
<script setup lang="ts">
import { fetchServer } from 'visujs/app'

const posts = await fetchServer('posts', async () => {
  const res = await fetch('https://api.example.com/posts')
  return res.json()
})
</script>

<template>
  <ul>
    <li v-for="p in posts" :key="p.id">{{ p.title }}</li>
  </ul>
</template>
```

Alias : `useFetch` (identique à `fetchServer`).

## Head & meta de page

```vue
<script setup lang="ts">
import { useHead, definePageMeta } from 'visujs/app'

definePageMeta({ layout: 'default', middleware: ['auth'] })

useHead({
  title: 'Accueil',
  titleTemplate: '%s · Mon site',
  meta: [{ name: 'description', content: '…' }],
})
</script>
```

`useHead` injecte le titre et les balises meta en SSR (`<!--visujs-head-->`) et met à jour le document côté client. `usePageMeta()` lit les métadonnées définies avec `definePageMeta`.

## Page d'erreur

`app/error.vue` reçoit la prop `error` (`statusCode`, `statusMessage`, `message`).

## Commandes

```bash
visujs dev
visujs build
visujs preview
```

## Exemple

```bash
cd ../examples/vue-ssr-ts
npm install
npm run dev
```

## Architecture

Voir [ARCHITECTURE.md](./ARCHITECTURE.md) pour l'arborescence complète du package (`core/`, `sfc/`, `router/`, `graph/`, etc.).

## Licence

MIT
