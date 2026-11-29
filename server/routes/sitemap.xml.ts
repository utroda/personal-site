import { serverQueryContent } from '#content/server'

// Static pages, plus every published post. Keep in sync with pages/.
const PAGES = ['', '/writing', '/about']

const toDay = (value: unknown) => {
  const match = String(value ?? '').match(/^\d{4}-\d{2}-\d{2}/)
  return match ? match[0] : ''
}

export default defineEventHandler(async (event) => {
  const site = useRuntimeConfig().public.siteUrl as string

  const posts = await serverQueryContent(event, '/posts')
    .where({ _draft: { $ne: true } })
    .only(['_path', 'publishDate', 'updatedDate'])
    .find()

  const urls = [
    ...PAGES.map((path) => ({ loc: `${site}${path}`, lastmod: '' })),
    ...posts.map((post) => ({
      loc: `${site}${post._path}`,
      lastmod: toDay(post.updatedDate || post.publishDate),
    })),
  ]

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(({ loc, lastmod }) => `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`
})
