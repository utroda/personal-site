// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devtools: { enabled: true },
  modules: ['@nuxt/content', '@nuxt/fonts'],
  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    public: {
      siteUrl: 'https://outwest.dev',
    },
  },

  app: {
    head: {
      link: [
        { rel: 'alternate', type: 'application/rss+xml', title: 'outwest.dev', href: '/rss.xml' },
      ],
    },
  },

  // Downloads the faces at build time and serves them from this origin, so
  // no request goes to Google and the CSS no longer blocks on a third party.
  // `global` is needed because main.css names the families inside custom
  // properties, which the module's CSS scan doesn't see.
  fonts: {
    families: [
      { name: 'Inter', weights: [400, 500, 600], global: true },
      { name: 'Space Grotesk', weights: [500, 600], global: true },
      { name: 'JetBrains Mono', weights: [400, 500], global: true },
    ],
    defaults: { styles: ['normal'], subsets: ['latin'] },
  },

  nitro: {
    prerender: {
      routes: ['/rss.xml', '/sitemap.xml'],
    },
  },

  content: {
    build: {
      markdown: {
        highlight: {
          // Code blocks sit on --ow-ink, so use a dark theme.
          theme: 'vitesse-dark',
          langs: ['js', 'ts', 'vue', 'php', 'css', 'html', 'json', 'bash', 'md', 'yaml'],
        },
      },
    },
    experimental: {
      // Node 26 ships `node:sqlite`, so no native better-sqlite3 build is needed.
      sqliteConnector: 'native',
    },
  },

  compatibilityDate: '2026-11-27'
})