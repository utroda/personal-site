<script setup>
const { data: bio } = await useAsyncData('bio', () => queryCollection('bio').first())

useSeoMeta({
  title: 'About',
  description: 'Jared West is a senior front-end engineer at Wild Alaskan Company, working on Vue architecture, performance and accessibility.',
})
</script>

<template>
  <div class="ow-page">
    <SiteHeader />

    <main class="about">
      <ContentRenderer v-if="bio" :value="bio" />
    </main>

    <SiteFooter />
  </div>
</template>

<style scoped>
.about { padding-top: 72px; font-size: 17px; line-height: 1.7; }
.about :deep(h1) { margin: 0 0 32px; font: 600 clamp(30px, 5.5vw, 40px)/1.18 var(--ow-font-display); letter-spacing: -0.025em; }
.about :deep(p) { margin: 24px 0 0; }
</style>
