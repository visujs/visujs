# create-visujs

Scaffold pour créer un projet [VisuJS](https://github.com/visujs/visujs).

## Usage

```bash
npm create visujs@latest
npm create visujs@latest mon-app

pnpm create visujs
pnpm create visujs mon-app

yarn create visujs mon-app
bun create visujs mon-app
```

Options :

```bash
npm create visujs@latest mon-app -- --template vue-ts
```

Templates disponibles : `vue-ts` (défaut).

## Développement local (avant publication npm)

Depuis la racine du dépôt :

```bash
node create-visujs/index.js ../mon-app-test
cd ../mon-app-test
pnpm install
# Pour tester avec visujs local :
pnpm add -D visujs@file:../visujs
pnpm dev
```

Ou avec `pnpm dlx` :

```bash
pnpm dlx file:./create-visujs mon-app-test
```

## Publication sur npm

Les packages `visujs` et `create-visujs` doivent être publiés séparément (convention npm : `npm create visujs` → package `create-visujs`).

```bash
cd create-visujs
npm publish --access public
```

Publier `visujs` en premier si ce n’est pas déjà fait :

```bash
cd visujs
npm publish --access public
```

Après publication, les utilisateurs peuvent lancer :

```bash
npm create visujs@latest mon-app
cd mon-app
npm install
npm run dev
```
