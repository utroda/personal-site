<script setup>
const props = defineProps({
  error: { type: Object, required: true },
})

const is404 = computed(() => props.error?.statusCode === 404)

// error.vue renders outside app.vue, so its titleTemplate and lang don't apply.
useHead({
  title: `${is404.value ? 'Page not found' : 'Something went wrong'} · outwest.dev`,
  htmlAttrs: { lang: 'en' },
})
useSeoMeta({ robots: 'noindex' })
</script>

<template>
  <div class="ow-page">
    <SiteHeader />

    <main class="error">
      <p class="code">{{ error?.statusCode || 'Error' }}</p>
      <h1>{{ is404 ? 'Page not found' : 'Something went wrong' }}</h1>
      <p class="lede">
        {{ is404 ? "That page doesn't exist, or it has moved." : 'An unexpected error stopped this page from loading.' }}
      </p>
      <NuxtLink to="/writing" class="back" @click.prevent="clearError({ redirect: '/writing' })">Browse all writing →</NuxtLink>
    </main>

    <SiteFooter />
  </div>
</template>

<style scoped>
.error { padding-top: 72px; }
.code { margin: 0 0 12px; font: 13px var(--ow-font-mono); letter-spacing: 0.06em; color: var(--ow-muted); }
h1 { margin: 0; font: 600 clamp(36px, 6vw, 48px)/1.1 var(--ow-font-display); letter-spacing: -0.03em; }
.lede { margin: 16px 0 0; font-size: 17px; color: var(--ow-muted); }
.back { display: inline-block; margin-top: 24px; padding: 10px 0; font-size: 15px; text-decoration: none; }
</style>
