<script setup lang="ts">
import { fetchServer, useHead, definePageMeta } from 'visujs/app'

definePageMeta({
  title: 'Accueil',
})

useHead({
  title: 'Accueil',
  titleTemplate: '%s · vue-ssr-ts',
  meta: [{ name: 'description', content: 'Exemple visujs avec fetchServer et useHead' }],
})

interface Post {
  id: number
  title: string
}

const posts = await fetchServer('posts', async () => {
  const res = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=3')
  if (!res.ok) throw new Error('API indisponible')
  return res.json() as Promise<Post[]>
})
</script>

<template>
  <section>
    <h1>vue-ssr-ts</h1>
    <p>Exemple TypeScript avec <code>fetchServer()</code> côté serveur :</p>
    <ul>
      <li v-for="post in posts" :key="post.id">{{ post.title }}</li>
    </ul>
  </section>
</template>
