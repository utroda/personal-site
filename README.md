# outwest.dev

Personal site and blog, built with Nuxt 4 and Nuxt Content 3 and deployed as a static site.

## Setup

Requires Node 26+ (pinned with Volta).

```bash
npm install
npm run dev        # http://localhost:3000
npm run generate   # static build in .output/public
npm run preview    # serve the build locally
npm test           # run the unit tests once
npm run test:watch # rerun them as files change
```

## Writing

Posts live in `content/posts/*.md` with this frontmatter:

```yaml
title: "Post title"
description: "One-line summary, used for meta tags and RSS."
publishDate: 2026-11-28
updatedDate: 2026-12-01   # optional
tags: ["Vue"]
draft: true               # optional; shown in dev, left out of builds entirely
```

Vue components in `app/components/content/` can be used in posts with MDC syntax, e.g. `:DemoFluids`.

RSS (`/rss.xml`) and the sitemap (`/sitemap.xml`) are generated from published posts.
