<script setup>
const { theme, toggleTheme } = useTheme()
</script>

<template>
  <header class="top">
    <NuxtLink to="/" class="mark">outwest.dev</NuxtLink>
    <div class="menu">
      <nav aria-label="Main">
        <NuxtLink to="/writing">Writing</NuxtLink>
        <NuxtLink to="/about">About</NuxtLink>
        <!-- Server route, not a Vue page: plain link. -->
        <a href="/rss.xml">RSS</a>
      </nav>
      <ThemeToggle :is-dark="theme === 'dark'" @toggle="toggleTheme" />
    </div>
  </header>
</template>

<style scoped>
.top { padding: 32px 0; display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; justify-content: space-between; }
.mark { font: 500 15px var(--ow-font-mono); color: var(--ow-ink); text-decoration: none; }
.menu { display: flex; gap: 20px; align-items: center; }
nav { display: flex; flex-wrap: wrap; gap: 4px 20px; font-size: 15px; }
/* Keep the name, links and toggle on one row on a phone. */
@media (max-width: 480px) {
  .top { column-gap: 12px; }
  .menu { gap: 14px; }
  nav { column-gap: 14px; }
}
nav a { padding: 10px 0; color: var(--ow-muted); text-decoration: none; }
nav a:hover, nav a.router-link-active { color: var(--ow-accent); }
</style>
