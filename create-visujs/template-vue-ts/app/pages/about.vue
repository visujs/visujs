<script setup lang="ts">
import { useHead, definePageMeta } from 'visujs/app'

definePageMeta({
  layout: 'default',
  middleware: [],
})

useHead({
  title: 'À propos',
  titleTemplate: '%s · {{title}}',
})
</script>

<template>
  <section>
    <h1>À propos</h1>
    <p>Projet <strong>{{title}}</strong> — Vue 3, TypeScript, SSR natif avec VisuJS.</p>
  </section>
</template>
