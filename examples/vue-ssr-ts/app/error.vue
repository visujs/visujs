<script setup lang="ts">
import type { VisujsError } from 'visujs/app'

defineProps<{
  error: VisujsError
}>()
</script>

<template>
  <section class="error">
    <h1>{{ error.statusCode ?? 500 }}</h1>
    <p>{{ error.statusMessage ?? error.message }}</p>
    <a href="/">Retour à l'accueil</a>
  </section>
</template>

<style scoped>
.error {
  padding: 2rem;
  text-align: center;
}
.error h1 {
  font-size: 3rem;
  color: #dc2626;
}
</style>
