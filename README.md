# visujs — monorepo

```
.
├── visujs/              # Package npm `visujs` (framework)
│   ├── src/
│   ├── bin/
│   └── package.json
└── examples/
    └── vue-ssr-ts/    # Exemple Vue 3 + TypeScript + SSR
```

## Développement du framework

```bash
cd visujs
npm install
npm run build
npm run typecheck
```

## Exemple

```bash
cd examples/vue-ssr-ts
npm install
npm run dev
```

Ou depuis la racine (workspaces) :

```bash
npm install
npm run dev:example
```

Documentation du package : [visujs/README.md](./visujs/README.md)
