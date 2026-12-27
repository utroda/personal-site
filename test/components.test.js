import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import MermaidDiagram from '~/components/MermaidDiagram.vue'
import PostLayout from '~/components/PostLayout.vue'
import SiteHeader from '~/components/SiteHeader.vue'
import ThemeToggle from '~/components/ThemeToggle.vue'
import ProsePre from '~/components/content/ProsePre.vue'
import TreeNode from '~/components/content/TreeNode.vue'
import { mockSystemTheme } from './helpers'

beforeEach(() => {
  mockSystemTheme('light')
  document.documentElement.dataset.theme = 'light'
})

const hrefs = (wrapper) => wrapper.findAll('a').map((link) => link.attributes('href'))

describe('ThemeToggle', () => {
  it.each([[true, 'true'], [false, 'false']])('tells assistive tech when isDark is %s', (isDark, pressed) => {
    const button = mount(ThemeToggle, { props: { isDark } }).get('button')
    expect(button.attributes('aria-label')).toBe('Dark theme')
    expect(button.attributes('aria-pressed')).toBe(pressed)
  })

  it('emits toggle on click', async () => {
    const wrapper = mount(ThemeToggle, { props: { isDark: false } })
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('toggle')).toHaveLength(1)
  })
})

describe('SiteHeader', () => {
  it('links to the main pages and the feed', () => {
    expect(hrefs(mount(SiteHeader))).toEqual(['/', '/writing', '/about', '/rss.xml'])
  })

  it('switches the theme from its toggle', async () => {
    const wrapper = mount(SiteHeader)
    const button = wrapper.get('button')
    expect(button.attributes('aria-pressed')).toBe('false')

    await button.trigger('click')
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})

describe('PostLayout', () => {
  const required = { title: 'A post', date: '2026-11-28' }
  const mountPost = (props) =>
    mount(PostLayout, { props: { ...required, ...props }, slots: { default: '<p id="content">Hello</p>' } })

  it('shows the title, date and content', () => {
    const wrapper = mountPost()
    expect(wrapper.get('h1').text()).toBe('A post')
    expect(wrapper.get('.meta').text()).toBe('Nov 28, 2026')
    expect(wrapper.get('time').attributes('datetime')).toBe('2026-11-28')
    expect(wrapper.get('article #content').text()).toBe('Hello')
  })

  it('leaves out the optional parts when there is nothing to show', () => {
    const wrapper = mountPost()
    expect(wrapper.find('.tags').exists()).toBe(false)
    expect(wrapper.find('aside').exists()).toBe(false)
    expect(wrapper.find('.pager').exists()).toBe(false)
  })

  it('shows the updated date, reading time and tags', () => {
    const wrapper = mountPost({ updated: '2026-12-01', readingTime: 4, tags: ['Vue', 'Canvas'] })
    expect(wrapper.get('.meta').text()).toBe('Nov 28, 2026 · Updated Dec 01, 2026 · 4 min read')
    expect(wrapper.findAll('time')[1].attributes('datetime')).toBe('2026-12-01')
    expect(wrapper.findAll('.tags span').map((tag) => tag.text())).toEqual(['Vue', 'Canvas'])
  })

  it('links the table of contents to the headings', () => {
    const wrapper = mountPost({ toc: [{ id: 'intro', text: 'Intro' }, { id: 'the-end', text: 'The end' }] })
    expect(hrefs(wrapper.get('aside'))).toEqual(['#intro', '#the-end'])
    expect(wrapper.get('aside a').text()).toBe('Intro')
  })

  it('links to the previous and next posts', () => {
    const wrapper = mountPost({
      prev: { href: '/posts/older', title: 'Older' },
      next: { href: '/posts/newer', title: 'Newer' },
    })
    const [prev, next] = wrapper.findAll('.pager a')
    expect(prev.attributes('href')).toBe('/posts/older')
    expect(prev.text()).toContain('Older')
    expect(next.attributes('href')).toBe('/posts/newer')
    expect(next.text()).toContain('Newer')
  })

  it('shows only the neighbor that exists', () => {
    const wrapper = mountPost({ next: { href: '/posts/newer', title: 'Newer' } })
    expect(hrefs(wrapper.get('.pager'))).toEqual(['/posts/newer'])
  })
})

describe('ProsePre', () => {
  const mountPre = (props) =>
    mount(ProsePre, {
      props,
      slots: { default: '<code>const a = 1</code>' },
      global: { stubs: { MermaidDiagram: true } },
    })

  it('wraps highlighted code in a pre with its class and filename', () => {
    const wrapper = mountPre({ language: 'js', filename: 'app.js', class: 'shiki' })
    expect(wrapper.get('.filename').text()).toBe('app.js')
    expect(wrapper.get('pre').classes()).toContain('shiki')
    expect(wrapper.get('pre code').text()).toBe('const a = 1')
    expect(wrapper.findComponent(MermaidDiagram).exists()).toBe(false)
  })

  it('has no filename bar without a filename', () => {
    expect(mountPre({ language: 'js' }).find('.filename').exists()).toBe(false)
  })

  it('draws a mermaid fence as a diagram', () => {
    const wrapper = mountPre({ language: 'mermaid', code: 'flowchart LR' })
    expect(wrapper.findComponent(MermaidDiagram).props('code')).toBe('flowchart LR')
    expect(wrapper.find('pre').exists()).toBe(false)
  })
})

describe('TreeNode', () => {
  const leaf = (value) => ({ value, left: null, right: null })

  it('renders a leaf without a nested list', () => {
    const wrapper = mount(TreeNode, { props: { node: leaf(7) } })
    expect(wrapper.text()).toBe('7')
    expect(wrapper.find('ul').exists()).toBe(false)
  })

  it('renders children left to right, each level darker than the last', () => {
    const node = { value: 1, left: { value: 2, left: null, right: leaf(4) }, right: leaf(3) }
    const items = mount(TreeNode, { props: { node } }).findAll('li')

    expect(items.map((item) => item.element.firstChild.textContent.trim())).toEqual(['1', '2', '4', '3'])
    const opacities = items.map((item) => Number(item.element.style.getPropertyValue('--opacity')))
    ;[0.15, 0.35, 0.55, 0.35].forEach((opacity, i) => expect(opacities[i]).toBeCloseTo(opacity))
  })
})
