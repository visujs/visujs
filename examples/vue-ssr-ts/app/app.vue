<template>
  <div class="layout">
    <header>
      <nav>
        <VisuLink to="/">Accueil</VisuLink>
        <VisuLink to="/about">À propos</VisuLink>
      </nav>
    </header>
    <main>
      <VisuView />
    </main>
  </div>
</template>

<style scoped>
.layout {
  font-family: system-ui, sans-serif;
  max-width: 48rem;
  margin: 0 auto;
  padding: 2rem;
}
nav {
  display: flex;
  gap: 1rem;
  margin-bottom: 2rem;
}
nav a {
  color: #2563eb;
  text-decoration: none;
}
nav a.router-link-active {
  font-weight: 600;
  text-decoration: underline;
}
</style>
