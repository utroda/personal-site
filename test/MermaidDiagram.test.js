import { flushPromises, mount } from '@vue/test-utils'
import mermaid from 'mermaid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MermaidDiagram from '~/components/MermaidDiagram.vue'
import { useTheme } from '~/composables/useTheme'
import { mockSystemTheme } from './helpers'

vi.mock('mermaid', () => ({ default: { initialize: vi.fn(), render: vi.fn() } }))

const code = 'flowchart LR\n  a --> b'

beforeEach(() => {
  mermaid.initialize.mockReset()
  mermaid.render.mockReset()
  mockSystemTheme('light')
  document.documentElement.dataset.theme = 'light'
  // happy-dom doesn't load fonts.
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: Promise.resolve() } })
})

// The diagram next to something that can switch the theme.
const mountDiagram = () => {
  let toggleTheme
  mount({
    setup() {
      ({ toggleTheme } = useTheme())
      return () => null
    },
  })
  return { wrapper: mount(MermaidDiagram, { props: { code } }), toggleTheme }
}

const settle = () => vi.dynamicImportSettled().then(flushPromises)

describe('MermaidDiagram', () => {
  it('shows a placeholder, then the drawn diagram', async () => {
    mermaid.render.mockResolvedValue({ svg: '<svg id="drawn"></svg>' })
    const { wrapper } = mountDiagram()
    expect(wrapper.find('.placeholder').exists()).toBe(true)

    await settle()
    expect(mermaid.render).toHaveBeenCalledExactlyOnceWith(expect.any(String), code)
    expect(wrapper.find('.canvas #drawn').exists()).toBe(true)
    expect(wrapper.find('.placeholder').exists()).toBe(false)
    expect(wrapper.classes()).toContain('is-ready')
  })

  it('shows the source when the diagram cannot be drawn', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failure = new Error('Parse error')
    mermaid.render.mockRejectedValue(failure)
    const { wrapper } = mountDiagram()

    await settle()
    expect(wrapper.get('.fallback').element.textContent).toBe(code)
    expect(wrapper.classes()).toContain('has-error')
    expect(logged).toHaveBeenCalledWith('[mermaid]', failure)
  })

  it('redraws with the new colors and a new id when the theme changes', async () => {
    mermaid.render.mockImplementation(async (id) => ({ svg: `<svg id="${id}"></svg>` }))
    document.documentElement.style.setProperty('--ow-ink', '#111111')
    const { wrapper, toggleTheme } = mountDiagram()
    await settle()

    document.documentElement.style.setProperty('--ow-ink', '#eeeeee')
    toggleTheme()
    await settle()

    const variables = mermaid.initialize.mock.calls.map(([options]) => options.themeVariables)
    expect(variables).toMatchObject([
      { darkMode: false, textColor: '#111111' },
      { darkMode: true, textColor: '#eeeeee' },
    ])
    const [firstId, secondId] = mermaid.render.mock.calls.map(([id]) => id)
    expect(secondId).not.toBe(firstId)
    expect(wrapper.get('svg').attributes('id')).toBe(secondId)
  })

  it('drops a slow render that a theme change has replaced', async () => {
    const finish = []
    mermaid.render.mockImplementation(() => new Promise((resolve) => finish.push(resolve)))
    const { wrapper, toggleTheme } = mountDiagram()
    await settle()
    toggleTheme()
    await settle()
    expect(finish).toHaveLength(2)

    finish[1]({ svg: '<svg id="new"></svg>' })
    await flushPromises()
    finish[0]({ svg: '<svg id="old"></svg>' })
    await flushPromises()
    expect(wrapper.get('svg').attributes('id')).toBe('new')
  })
})
