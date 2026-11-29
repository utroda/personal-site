<script setup>
import { isoDate, published, readingTime } from '~/utils'

const route = useRoute()
const config = useRuntimeConfig()
const path = route.path.replace(/\/$/, '')

const { data: doc } = await useAsyncData(`post-${path}`, () => queryContent(path).where(published).findOne())

if (!doc.value) {
  throw createError({ statusCode: 404, statusMessage: 'Post not found', fatal: true })
}

// Sorted newest first, so surround is [newer, older].
const { data: surround } = await useAsyncData(`surround-${path}`, () =>
  queryContent('/posts')
    .where(published)
    .only(['_path', 'title'])
    .sort({ publishDate: -1 })
    .findSurround(path)
)

const toLink = (p) => (p ? { href: p._path, title: p.title } : null)
const prev = computed(() => toLink(surround.value?.[1]))
const next = computed(() => toLink(surround.value?.[0]))

const toc = computed(() =>
  (doc.value.body?.toc?.links ?? []).map(({ id, text }) => ({ id, text }))
)

const minutes = computed(() => readingTime(doc.value.body))

const url = `${config.public.siteUrl}${path}`
useSeoMeta({
  title: doc.value.title,
  description: doc.value.description,
  ogTitle: doc.value.title,
  ogDescription: doc.value.description,
  ogType: 'article',
  articlePublishedTime: isoDate(doc.value.publishDate),
  articleModifiedTime: doc.value.updatedDate ? isoDate(doc.value.updatedDate) : undefined,
  articleTag: doc.value.tags,
})

useHead({
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: doc.value.title,
      description: doc.value.description,
      url,
      mainEntityOfPage: url,
      datePublished: isoDate(doc.value.publishDate),
      dateModified: isoDate(doc.value.updatedDate || doc.value.publishDate),
      keywords: (doc.value.tags ?? []).join(', '),
      author: { '@type': 'Person', name: 'Jared West', url: `${config.public.siteUrl}/about` },
    }),
  }],
})
</script>

<template>
  <PostLayout
    :title="doc.title"
    :date="String(doc.publishDate)"
    :updated="doc.updatedDate ? String(doc.updatedDate) : ''"
    :reading-time="minutes"
    :tags="doc.tags ?? []"
    :toc="toc"
    :prev="prev"
    :next="next"
  >
    <ContentRenderer :value="doc" />
  </PostLayout>
</template>
