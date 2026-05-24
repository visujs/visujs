# Architecture visujs

```
src/
├── index.ts              # API publique
├── build.ts              # CLI build
├── dev.ts                # CLI dev + preview
├── context.ts            # Contexte global de build
│
├── types/                # Types partagés
├── core/                 # Config, pipeline, bundler, lifecycle
├── fs/                   # Lecture fichiers, glob, app-paths
├── graph/                # Graphe de modules
├── resolver/             # Résolution imports
├── transform/            # Pipeline de transformation
├── sfc/                  # Compilateur Vue SFC
├── router/               # Pages & routes
├── plugin/               # Système de plugins + builtins
├── optimize/             # Optimisations (extensible)
├── output/               # Émission client / serveur
├── runtime/              # fetchServer, SSR context, hydration
├── server/               # HTTP dev + preview
├── cache/                # Cache modules & build
└── utils/                # path, fs, logger, hash
```

## Flux

1. **CLI** (`dev.ts` / `build.ts`) → `resolveConfig` → `BuildContext`
2. **Pipeline** → génère `.visujs/`, construit le graphe
3. **Dev** → `server/ssr-dev-server` ou `static-dev-server`
4. **Build** → `output/vue-build` ou `output/static-build`
