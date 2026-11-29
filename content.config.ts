import { defineCollection, defineContentConfig, z } from '@nuxt/content'

export default defineContentConfig({
  collections: {
    posts: defineCollection({
      type: 'page',
      source: 'posts/*.md',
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
