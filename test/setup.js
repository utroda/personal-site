import { config, enableAutoUnmount } from '@vue/test-utils'
import { afterEach, vi } from 'vitest'
import { computed, h, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import MermaidDiagram from '~/components/MermaidDiagram.vue'
import SiteFooter from '~/components/SiteFooter.vue'
import SiteHeader from '~/components/SiteHeader.vue'
import ThemeToggle from '~/components/ThemeToggle.vue'
import FluidCanvas from '~/components/content/FluidCanvas.vue'
import { useTheme } from '~/composables/useTheme'

// Nuxt adds these imports at build time. Here they're globals: the real ones
// where possible, small stand-ins for what needs a running Nuxt app.
const states = new Map()

Object.assign(globalThis, {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
  useTheme,
  useState: (key, init) => {
    if (!states.has(key)) states.set(key, ref(init?.()))
    return states.get(key)
  },
  defineEventHandler: (handler) => handler,
})

config.global.components = {
  FluidCanvas,
  MermaidDiagram,
  SiteFooter,
  SiteHeader,
  ThemeToggle,
  NuxtLink: {
    props: { to: { type: String, required: true } },
    setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()),
  },
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  states.clear()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('style')
})

// Hooks run last to first, so components unmount before the cleanup above.
enableAutoUnmount(afterEach)
