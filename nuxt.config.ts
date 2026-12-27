import vitesseDark from 'shiki/themes/vitesse-dark.mjs'
import { themeScript } from './app/lib/theme.js'

// Vitesse Dark, with the colors that are too faint on our code background
// brightened to at least 4.5:1, also on a highlighted line.
const codeTheme = {
  ...vitesseDark,
  name: 'outwest-dark',
  colorReplacements: {
    '#758575dd': '#8FA08F', // comments
    '#666666': '#9AA39E',   // punctuation
    '#c98a7d77': '#C98A7D', // string quotes
    '#b8a96577': '#B8A965', // property quotes
    '#4d9375': '#5FAE8B',   // keywords, tags
    '#cb7676': '#D98686',   // storage, operators
    '#4c9a91': '#58ADA3',   // numbers
    '#c4704f': '#D98A6B',   // regular expressions
    '#6872ab': '#8E98CC',   // type identifiers
    '#5d99a9': '#6FAEBF',   // markdown quotes
    '#dedcd590': '#BFBDB6', // markdown links
  },
}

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
      // Ahead of the stylesheets, so the theme is settled before first paint.
      script: [{ innerHTML: themeScript, tagPriority: 'critical' }],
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
          // Code blocks sit on --ow-code-ground, which is dark in both themes.
          theme: { default: codeTheme },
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