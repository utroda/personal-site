// Nuxt Content v2 only treats `_draft: true` (or a `.draft.md` filename) as a
// draft; a plain `draft: true` in frontmatter is ignored and the post ships.
// Map it so drafts stay visible in `nuxt dev` but drop out of production
// queries, the RSS feed and the sitemap.
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('content:file:afterParse', (file) => {
    if (file._id?.endsWith('.md') && file.draft === true) file._draft = true
  })
})
