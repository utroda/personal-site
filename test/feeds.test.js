import { beforeEach, describe, expect, it, vi } from 'vitest'
import rss from '../server/routes/rss.xml.ts'
import sitemap from '../server/routes/sitemap.xml.ts'
import { mockPosts } from './helpers'

const event = {}
const setHeader = vi.fn()

beforeEach(() => {
  setHeader.mockReset()
  vi.stubGlobal('setHeader', setHeader)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { siteUrl: 'https://example.test' } }))
})

const post = (slug, fields) => ({ path: `/posts/${slug}`, title: slug, description: '', ...fields })

describe('rss.xml', () => {
  const items = async (posts) => {
    mockPosts(posts)
    return (await rss(event)).match(/<item>[\s\S]*?<\/item>/g) ?? []
  }

  it('is served as an RSS feed for the site', async () => {
    mockPosts([])
    const xml = await rss(event)
    expect(setHeader).toHaveBeenCalledWith(event, 'content-type', 'application/rss+xml; charset=utf-8')
    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss version="2\.0">/)
    expect(xml).toContain('<link>https://example.test</link>')
    expect(xml).not.toContain('<item>')
  })

  it('describes each post', async () => {
    const [item] = await items([post('one', { title: 'One', description: 'First post', publishDate: '2026-11-28' })])
    expect(item).toContain('<title>One</title>')
    expect(item).toContain('<link>https://example.test/posts/one</link>')
    expect(item).toContain('<guid>https://example.test/posts/one</guid>')
    expect(item).toContain('<pubDate>Sat, 28 Nov 2026 00:00:00 GMT</pubDate>')
    expect(item).toContain('<description>First post</description>')
  })

  it('lists the newest post first', async () => {
    const list = await items([
      post('middle', { publishDate: '2026-05-01' }),
      post('newest', { publishDate: '2026-11-28' }),
      post('oldest', { publishDate: '2025-01-01' }),
    ])
    expect(list.map((item) => item.match(/<title>(.*)<\/title>/)[1])).toEqual(['newest', 'middle', 'oldest'])
  })

  it('escapes the title and description', async () => {
    const [item] = await items([
      post('one', { title: `<b> & "it's"`, description: 'a < b && c > d', publishDate: '2026-11-28' }),
    ])
    expect(item).toContain('<title>&lt;b&gt; &amp; &quot;it&apos;s&quot;</title>')
    expect(item).toContain('<description>a &lt; b &amp;&amp; c &gt; d</description>')
  })

  it.each([undefined, 'soon'])('leaves out the date when it is %j', async (publishDate) => {
    const [item] = await items([post('one', { description: undefined, publishDate })])
    expect(item).toContain('<title>one</title>')
    expect(item).toContain('<description></description>')
    expect(item).not.toContain('pubDate')
    expect(item).not.toContain('Invalid Date')
  })

  it('leaves out drafts', async () => {
    const list = await items([
      post('live', { publishDate: '2026-11-28' }),
      post('secret', { publishDate: '2026-11-29', draft: true }),
    ])
    expect(list).toHaveLength(1)
    expect(list[0]).toContain('/posts/live')
  })
})

describe('sitemap.xml', () => {
  const urls = async (posts) => {
    mockPosts(posts)
    return (await sitemap(event)).match(/<url>.*<\/url>/g)
  }
  const STATIC_PAGES = [
    '<url><loc>https://example.test</loc></url>',
    '<url><loc>https://example.test/writing</loc></url>',
    '<url><loc>https://example.test/about</loc></url>',
  ]

  it('is served as XML and lists the static pages', async () => {
    expect(await urls([])).toEqual(STATIC_PAGES)
    expect(setHeader).toHaveBeenCalledWith(event, 'content-type', 'application/xml; charset=utf-8')
  })

  it('dates a post by its last update, or else when it was published', async () => {
    const list = await urls([
      post('one', { publishDate: '2026-11-28' }),
      post('two', { publishDate: '2026-11-28', updatedDate: '2026-12-01T08:00:00.000Z' }),
    ])
    expect(list.slice(3)).toEqual([
      '<url><loc>https://example.test/posts/one</loc><lastmod>2026-11-28</lastmod></url>',
      '<url><loc>https://example.test/posts/two</loc><lastmod>2026-12-01</lastmod></url>',
    ])
  })

  it.each([undefined, 'soon'])('lists a post without lastmod when its date is %j', async (publishDate) => {
    const list = await urls([post('one', { publishDate })])
    expect(list.at(-1)).toBe('<url><loc>https://example.test/posts/one</loc></url>')
  })

  it('leaves out drafts', async () => {
    const list = await urls([
      post('live', { publishDate: '2026-11-28' }),
      post('secret', { publishDate: '2026-11-29', draft: true }),
    ])
    expect(list).toHaveLength(4)
    expect(list.join()).not.toContain('secret')
  })
})
