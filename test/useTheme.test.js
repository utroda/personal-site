import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { watch } from 'vue'
import { useTheme } from '~/composables/useTheme'
import { blockStorage, mockSystemTheme } from './helpers'

const html = document.documentElement

// Mount a component that uses the theme, on a page where the inline script
// has already put `initial` on <html>.
const mountTheme = (initial = 'light') => {
  html.dataset.theme = initial
  let result
  const wrapper = mount({
    setup() {
      result = useTheme()
      return () => null
    },
  })
  return { ...result, wrapper }
}

describe('useTheme', () => {
  it('picks up the theme already on the page', () => {
    mockSystemTheme('light')
    expect(mountTheme('dark').theme.value).toBe('dark')
  })

  it('toggles both ways, updating the page and saving the choice', () => {
    mockSystemTheme('light')
    const { theme, toggleTheme } = mountTheme('light')

    for (const expected of ['dark', 'light']) {
      toggleTheme()
      expect(theme.value).toBe(expected)
      expect(html.dataset.theme).toBe(expected)
      expect(localStorage.getItem('theme')).toBe(expected)
    }
  })

  it('still toggles when storage is blocked', () => {
    mockSystemTheme('light')
    blockStorage()
    const { theme, toggleTheme } = mountTheme('light')
    toggleTheme()
    expect(theme.value).toBe('dark')
    expect(html.dataset.theme).toBe('dark')
  })

  it('shares one theme between components', () => {
    mockSystemTheme('light')
    const first = mountTheme(), second = mountTheme()
    first.toggleTheme()
    expect(second.theme.value).toBe('dark')
  })

  it('updates the page before anything watching the theme runs', () => {
    mockSystemTheme('light')
    const { theme, toggleTheme } = mountTheme('light')
    let seen
    const stop = watch(theme, () => { seen = html.dataset.theme }, { flush: 'sync' })
    toggleTheme()
    stop()
    expect(seen).toBe('dark')
  })

  it('follows the system until the visitor chooses', () => {
    const system = mockSystemTheme('light')
    const { theme, toggleTheme } = mountTheme('light')

    system.change('dark')
    expect(theme.value).toBe('dark')
    expect(html.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBeNull()

    system.change('light')
    expect(theme.value).toBe('light')

    toggleTheme()
    system.change('dark')
    system.change('light')
    expect(theme.value).toBe('dark')
    expect(html.dataset.theme).toBe('dark')
  })

  it('stops listening to the system on unmount', () => {
    const system = mockSystemTheme('light')
    const { wrapper } = mountTheme('light')
    expect(system.listeners.size).toBe(1)

    wrapper.unmount()
    expect(system.listeners.size).toBe(0)
  })
})
