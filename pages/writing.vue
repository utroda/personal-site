<script setup>
import { formatDate, isoDate, published } from '~/utils'

const { data: posts } = await useAsyncData('all-posts', () =>
  queryContent('/posts')
    .where(published)
    .only(['_path', 'title', 'description', 'publishDate', 'tags'])
    .sort({ publishDate: -1 })
    .find()
)

// Group by year, newest first.
const years = computed(() => {
  const groups = new Map()
  for (const post of posts.value ?? []) {
    const year = isoDate(post.publishDate).slice(0, 4) || 'Undated'
    if (!groups.has(year)) groups.set(year, [])
    groups.get(year).push(post)
  }
  return [...groups]
})

useSeoMeta({
  title: 'Writing',
  description: 'Posts on Vue, front-end performance, accessibility and canvas experiments.',
})
</script>

<template>
  <div class="ow-page">
    <SiteHeader />

    <main>
      <h1>Writing</h1>
      <p class="lede">Vue architecture, performance, accessibility and the occasional canvas experiment.</p>

      <section v-for="[year, list] in years" :key="year" :aria-labelledby="`year-${year}`">
        <h2 :id="`year-${year}`">{{ year }}</h2>
        <ul>
          <li v-for="post in list" :key="post._path">
            <NuxtLink :to="post._path">
              <span class="title">{{ post.title }}</span>
              <time :datetime="isoDate(post.publishDate)">{{ formatDate(post.publishDate, { month: 'short', day: '2-digit' }) }}</time>
              <span v-if="post.description" class="desc">{{ post.description }}</span>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </main>

    <SiteFooter />
  </div>
</template>

<style scoped>
h1 { margin: 0; padding-top: 72px; font: 600 clamp(36px, 6vw, 48px)/1.1 var(--ow-font-display); letter-spacing: -0.03em; }
.lede { margin: 16px 0 0; font-size: 17px; color: var(--ow-muted); }

section { padding-top: 56px; }
h2 { margin: 0 0 8px; font: 400 13px var(--ow-font-mono); letter-spacing: 0.06em; color: var(--ow-muted); }
li a {
  display: flex; flex-wrap: wrap; gap: 4px 24px; align-items: baseline; justify-content: space-between;
  padding: 18px 0; border-bottom: 1px solid var(--ow-line); color: var(--ow-ink); text-decoration: none;
}
.title { flex: 999 1 360px; min-width: 0; font-size: 17px; font-weight: 500; }
li a:hover .title { color: var(--ow-accent); text-decoration: underline; text-underline-offset: 4px; }
time { font: 13px var(--ow-font-mono); color: var(--ow-muted); }
.desc { flex-basis: 100%; font-size: 15px; color: var(--ow-muted); }
</style>
