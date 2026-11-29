import { readdirSync, readFileSync } from 'node:fs'
import { defineCollection, defineContentConfig, z } from '@nuxt/content'

// Query-time filtering (utils `published()`) only hides drafts from lists:
// Nuxt Content still ships every row to the client in its SQL dump. So
// outside dev, drop draft files from the collection source entirely.
const draftPosts = () =>
  readdirSync('content/posts')
    .filter((file) => file.endsWith('.md'))
    .filter((file) => {
      const frontmatter = readFileSync(`content/posts/${file}`, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)
      return /^draft:\s*true\s*$/m.test(frontmatter?.[1] ?? '')
    })
    .map((file) => `posts/${file}`)

const isDev = process.env.NODE_ENV === 'development'

export default defineContentConfig({
  collections: {
    posts: defineCollection({
      type: 'page',
      source: {
        include: 'posts/*.md',
        exclude: isDev ? [] : draftPosts(),
      },
      schema: z.object({
        // Kept as strings ('YYYY-MM-DD'); utils/index.js parses them in UTC.
        publishDate: z.string(),
        updatedDate: z.string().optional(),
        tags: z.array(z.string()).default([]),
        // Drafts show in `nuxt dev` and drop out of builds, RSS and the sitemap.
        draft: z.boolean().default(false),
      }),
    }),
    bio: defineCollection({
      type: 'page',
      source: '_bio.md',
    }),
  },
})
