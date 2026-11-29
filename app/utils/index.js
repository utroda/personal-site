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

// Rough reading time from a Nuxt Content v3 body (minimark). Nodes are
// strings (text) or [tag, props, ...children] tuples.
const readingTime = (body, wordsPerMinute = 230) => {
  let words = 0
  const walk = (node) => {
    if (typeof node === 'string') words += node.trim().split(/\s+/).filter(Boolean).length
    else if (Array.isArray(node)) node.slice(2).forEach(walk)
  }
  body?.value?.forEach(walk)
  return Math.max(1, Math.round(words / wordsPerMinute))
}

// Nuxt Content doesn't filter drafts itself. Call this on every post query:
// drafts show in `nuxt dev` and are hidden in builds.
const published = (query) => (import.meta.dev ? query : query.where('draft', '=', false))

export {
  published,
  formatDate,
  isoDate,
  readingTime,
}
