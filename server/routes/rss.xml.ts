import { serverQueryContent } from '#content/server'

const escape = (s: unknown) =>
  String(s ?? '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!)

export default defineEventHandler(async (event) => {
  const site = useRuntimeConfig().public.siteUrl as string

  const posts = await serverQueryContent(event, '/posts')
    .where({ _draft: { $ne: true } })
    .only(['_path', 'title', 'description', 'publishDate'])
    .sort({ publishDate: -1 })
    .find()

  const items = posts
    .map((post) => {
      const link = `${site}${post._path}`
      const date = new Date(post.publishDate)
      return `    <item>
      <title>${escape(post.title)}</title>
      <link>${link}</link>
      <guid>${link}</guid>
      ${Number.isNaN(date.getTime()) ? '' : `<pubDate>${date.toUTCString()}</pubDate>`}
      <description>${escape(post.description)}</description>
    </item>`
    })
    .join('\n')

  setHeader(event, 'content-type', 'application/rss+xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>outwest.dev</title>
    <link>${site}</link>
    <description>Writing on Vue architecture, front-end performance and the trade-offs behind the decisions.</description>
${items}
  </channel>
</rss>
`
})
