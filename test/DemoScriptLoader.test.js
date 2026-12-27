import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import DemoScriptLoader from '~/components/content/DemoScriptLoader.vue'

const FINISHED = 'Vue component finished processing'

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('requestIdleCallback', undefined)
})

const mountDemo = () => {
  const wrapper = mount(DemoScriptLoader)
  const [start, clear] = wrapper.findAll('button')
  const messages = () => wrapper.findAll('.log').map((log) => log.get('span:last-child').text())
  const advance = async (ms) => {
    await vi.advanceTimersByTimeAsync(ms)
    await nextTick()
  }
  return { wrapper, start, clear, messages, advance }
}

describe('DemoScriptLoader', () => {
  it('starts empty, with nothing to clear', () => {
    const { wrapper, clear, messages } = mountDemo()
    expect(messages()).toEqual([])
    expect(wrapper.find('.empty').exists()).toBe(true)
    expect(clear.attributes('disabled')).toBeDefined()
  })

  it('logs each strategy in the order it would load', async () => {
    const { wrapper, start, messages, advance } = mountDemo()
    await start.trigger('click')
    expect(messages()).toEqual([
      'Starting simultaneous loading comparison...',
      'Starting regular script load',
      'Starting async script load',
      'Starting defer script load',
      'Vue component mounted, waiting for idle time',
    ])
    expect(wrapper.find('.empty').exists()).toBe(false)

    await advance(3000)
    expect(messages().slice(5)).toEqual([
      'Async script downloaded',
      'Async script executed',
      'Regular script downloaded and executed',
      'Defer script downloaded',
      'Defer script executed (after HTML parse)',
      'Script downloaded by Vue component',
      'Vue component executed script (during idle time)',
      FINISHED,
    ])
  })

  it('waits for the browser to be idle where it can', async () => {
    const requestIdle = vi.fn()
    vi.stubGlobal('requestIdleCallback', requestIdle)
    const { start, messages, advance } = mountDemo()
    await start.trigger('click')
    await advance(5000)
    expect(messages()).not.toContain(FINISHED)

    requestIdle.mock.calls[0][0]()
    await advance(100)
    expect(messages()).toContain(FINISHED)
  })

  it('clears the log and stops the run', async () => {
    const { start, clear, messages, advance } = mountDemo()
    await start.trigger('click')
    await advance(900)
    await clear.trigger('click')
    expect(messages()).toEqual([])

    await advance(5000)
    expect(messages()).toEqual([])
  })

  it('starts over when pressed again', async () => {
    const { start, messages, advance } = mountDemo()
    await start.trigger('click')
    await advance(900)
    await start.trigger('click')
    await advance(3000)
    expect(messages()).toHaveLength(13)
  })

  it('leaves no timers behind on unmount', async () => {
    const { wrapper, start } = mountDemo()
    await start.trigger('click')
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
