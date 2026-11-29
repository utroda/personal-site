<script setup>
import { formatDate, isoDate } from '~/utils'

// Wrap a rendered markdown post. Headings in the slot carry ids
// (Nuxt Content adds them) matching `toc` entries so the links resolve.
defineProps({
  title: { type: String, required: true },
  date: { type: String, required: true },        // ISO date or timestamp
  updated: { type: String, default: '' },
  readingTime: { type: Number, default: 0 },     // minutes
  tags: { type: Array, default: () => [] },
  toc: { type: Array, default: () => [] },       // [{ id, text }]
  prev: { type: Object, default: null },         // { href, title }
  next: { type: Object, default: null },
})
</script>

<template>
  <div class="ow-page post-page">
    <SiteHeader />

    <main>
      <div class="head">
        <p v-if="tags.length" class="tags">
          <span v-for="tag in tags" :key="tag">{{ tag }}</span>
        </p>
        <h1>{{ title }}</h1>
        <p class="meta">
          <time :datetime="isoDate(date)">{{ formatDate(date) }}</time>
          <template v-if="updated"> · Updated <time :datetime="isoDate(updated)">{{ formatDate(updated) }}</time></template>
          <template v-if="readingTime"> · {{ readingTime }} min read</template>
        </p>
      </div>

      <div class="body">
        <aside v-if="toc.length">
          <nav aria-label="On this page">
            <p class="label">On this page</p>
            <a v-for="item in toc" :key="item.id" :href="`#${item.id}`">{{ item.text }}</a>
          </nav>
        </aside>

        <article class="prose">
          <slot />
          <nav v-if="prev || next" aria-label="More posts" class="pager">
            <NuxtLink v-if="prev" :to="prev.href"><small>← Previous</small><span>{{ prev.title }}</span></NuxtLink>
            <NuxtLink v-if="next" :to="next.href" class="next"><small>Next →</small><span>{{ next.title }}</span></NuxtLink>
          </nav>
        </article>
      </div>
    </main>

    <SiteFooter />
  </div>
</template>

<style scoped>
/* Same column as the home page (.ow-page) so nothing shifts between pages. */
.post-page { font-size: 17px; line-height: 1.7; }

.head { padding-top: 72px; }
.tags { margin: 0 0 20px; display: flex; flex-wrap: wrap; gap: 8px; font-size: 13px; font-weight: 500; }
.tags span { padding: 4px 12px; border-radius: 999px; background: var(--ow-accent-soft); color: var(--ow-accent); }
@media (max-width: 600px) {
  .tags { margin-bottom: 16px; gap: 6px; font-size: 11px; }
  .tags span { padding: 3px 9px; }
}
h1 { margin: 0; font: 600 clamp(36px, 6vw, 56px)/1.06 var(--ow-font-display); letter-spacing: -0.035em; }
.meta { margin: 20px 0 0; font: 13px var(--ow-font-mono); color: var(--ow-muted); }

.body { position: relative; padding-top: 48px; }
.prose { min-width: 0; }

/* Markdown content */
.prose :deep(h2) { margin: 48px 0 16px; font: 600 28px/1.3 var(--ow-font-display); letter-spacing: -0.02em; scroll-margin-top: 24px; }
.prose :deep(h3) { margin: 36px 0 12px; font: 600 21px/1.35 var(--ow-font-display); letter-spacing: -0.01em; scroll-margin-top: 24px; }
.prose :deep(:is(h2, h3, h4) a) { color: inherit; text-decoration: none; }
.prose :deep(p) { margin: 0 0 22px; }
.prose :deep(ul) { margin: 0 0 22px; padding-left: 1.4em; list-style: disc; }
.prose :deep(ol) { margin: 0 0 22px; padding-left: 1.4em; list-style: decimal; }
.prose :deep(li) { margin: 0 0 6px; }
.prose :deep(li::marker) { color: var(--ow-muted); }
.prose :deep(a) { text-underline-offset: 3px; }
.prose :deep(blockquote) { margin: 0 0 28px; padding: 16px 20px; border-left: 3px solid var(--ow-accent); background: var(--ow-accent-soft); border-radius: 0 var(--ow-radius) var(--ow-radius) 0; }
.prose :deep(blockquote p:last-child) { margin-bottom: 0; }
.prose :deep(hr) { margin: 40px 0; border: 0; border-top: 1px solid var(--ow-line); }
.prose :deep(img) { margin: 0 0 28px; border-radius: var(--ow-radius); border: 1px solid var(--ow-line); }
.prose :deep(table) { width: 100%; margin: 0 0 28px; border-collapse: collapse; font-size: 15px; }
.prose :deep(th) { padding: 8px 12px 8px 0; border-bottom: 1px solid var(--ow-ink); font: 500 12px var(--ow-font-mono); letter-spacing: 0.06em; text-transform: uppercase; color: var(--ow-muted); text-align: left; }
.prose :deep(td) { padding: 10px 12px 10px 0; border-bottom: 1px solid var(--ow-line); font-variant-numeric: tabular-nums; }
.prose :deep(:not(pre) > code) { font: 15px var(--ow-font-mono); padding: 2px 6px; background: var(--ow-accent-soft); border-radius: 6px; }

/* Only shown on wide screens, in the margin beside the column. */
aside { display: none; font-size: 14px; }
aside nav { display: flex; flex-direction: column; border-left: 2px solid var(--ow-line); }
.label { margin: 0 0 10px; padding-left: 14px; font: 12px var(--ow-font-mono); letter-spacing: 0.06em; text-transform: uppercase; color: var(--ow-muted); }
aside a { padding: 6px 14px; color: var(--ow-muted); text-decoration: none; }
aside a:hover { color: var(--ow-accent); }

/* Wide screens: show the list in the empty margin right of the column,
   so the column itself stays put. 680 column + 2 × (48 gap + 200 list). */
@media (min-width: 1200px) {
  aside { display: block; position: absolute; top: 48px; bottom: 0; left: calc(100% + 48px); width: 200px; margin: 0; }
  aside nav { position: sticky; top: 32px; }
}

.pager { margin-top: 56px; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
.pager a { padding: 20px; border: 1px solid var(--ow-line); border-radius: var(--ow-radius); background: var(--ow-surface); color: var(--ow-ink); text-decoration: none; }
.pager a:hover { border-color: var(--ow-accent); }
.pager .next { text-align: right; }
.pager small { display: block; font: 12px var(--ow-font-mono); color: var(--ow-muted); }
.pager span { display: block; margin-top: 6px; font: 500 18px/1.3 var(--ow-font-display); }

</style>
