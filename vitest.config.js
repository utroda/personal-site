import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// West of UTC, where a date read as UTC but shown in local time slips back a
// day. Set here because the test workers inherit it when they start.
process.env.TZ = 'America/Los_Angeles'

// Nuxt sets import.meta.dev at build time. Point it at a global that a test can
// switch with vi.stubGlobal; Vitest reads `define` only once, before tests run.
const nuxtDevFlag = {
  name: 'nuxt-dev-flag',
  transform: (code, id) =>
    id.includes('/app/') && code.includes('import.meta.dev')
      ? { code: code.replaceAll('import.meta.dev', 'globalThis.__NUXT_DEV__'), map: null }
      : undefined,
}

export default defineConfig({
  plugins: [vue(), nuxtDevFlag],
  resolve: {
    alias: { '~': fileURLToPath(new URL('./app', import.meta.url)) },
  },
  // The project's tsconfig files extend ones Nuxt generates in .nuxt, which a
  // fresh clone doesn't have yet.
  oxc: { tsconfig: false },
  test: {
    environment: 'happy-dom',
    include: ['test/**/*.test.js'],
    setupFiles: ['./test/setup.js'],
    unstubGlobals: true,
  },
})
