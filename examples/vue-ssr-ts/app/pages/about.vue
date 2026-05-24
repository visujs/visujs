<script setup lang="ts">
import { useHead, definePageMeta } from 'visujs/app'

definePageMeta({
  layout: 'default',
  middleware: [],
})

useHead({
  title: 'À propos',
  titleTemplate: '%s · vue-ssr-ts',
})
</script>

<template>
  <section>
    <h1>À propos</h1>
    <p>Exemple <strong>vue-ssr-ts</strong> — Vue 3, TypeScript, SSR natif avec visujs.</p>
  </section>
</template>
