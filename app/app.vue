<script setup>
const route = useRoute()
const config = useRuntimeConfig()
// Trailing slashes and query strings never change the page, so drop them.
const canonical = computed(() => `${config.public.siteUrl}${route.path.replace(/\/$/, '')}`)

useSeoMeta({
  ogSiteName: 'outwest.dev',
  ogUrl: canonical,
  twitterCard: 'summary',
})

useHead({
  link: [{ rel: 'canonical', href: canonical }],
  htmlAttrs: {
    lang: 'en',
  },
  titleTemplate: (title) => (title ? `${title} · outwest.dev` : 'outwest.dev'),
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
