// Frontmatter dates arrive either as 'YYYY-MM-DD' strings or as ISO
// timestamps (YAML dates serialised to JSON). Read the calendar date and
// format it in UTC so it never shifts a day in the reader's timezone.
const toUTCDate = (value) => {
  const match = String(value ?? '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (!match) return null
  const [, y, m, d] = match.map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

const formatDate = (value, options = { month: 'short', day: '2-digit', year: 'numeric' }) => {
  const date = toUTCDate(value)
  return date ? date.toLocaleDateString('en-US', { ...options, timeZone: 'UTC' }) : ''
}

// 'YYYY-MM-DD' for <time datetime>.
const isoDate = (value) => toUTCDate(value)?.toISOString().slice(0, 10) ?? ''

// Rough reading time from a Nuxt Content body AST.
const readingTime = (body, wordsPerMinute = 230) => {
  let words = 0
  const walk = (node) => {
    if (!node) return
    if (node.type === 'text' && node.value) words += node.value.trim().split(/\s+/).filter(Boolean).length
    node.children?.forEach(walk)
  }
  walk(body)
  return Math.max(1, Math.round(words / wordsPerMinute))
}

// Nuxt Content v2 doesn't filter drafts itself. Pass this to `.where()` on
// every post query: drafts show in `nuxt dev` and are hidden in builds.
// (server/plugins/drafts.ts maps frontmatter `draft: true` to `_draft`.)
const published = import.meta.dev ? {} : { _draft: { $ne: true } }

export {
  published,
  formatDate,
  isoDate,
  readingTime,
}
