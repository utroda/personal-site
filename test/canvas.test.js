import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import DemoFluids from '~/components/content/DemoFluids.vue'
import DemoRndWalk from '~/components/content/DemoRndWalk.vue'
import FluidCanvas from '~/components/content/FluidCanvas.vue'
import { mockSystemTheme } from './helpers'

const LIGHT = { '--ow-ground': '#ffffff', '--ow-fluid-walker': '#000000', '--ow-fluid-pointer': '#ff0000', '--ow-accent': '#102030' }
const DARK = { '--ow-ground': '#000000', '--ow-fluid-walker': '#00ff00', '--ow-fluid-pointer': '#ff0000', '--ow-accent': '#a0b0c0' }

let frames     // a copy of the pixels each time a component draws them
let callbacks  // animation frames waiting to run, by id
let observer

const setColors = (colors) => {
  for (const [name, value] of Object.entries(colors)) document.documentElement.style.setProperty(name, value)
}

const switchTo = async (theme, colors) => {
  setColors(colors)
  useState('theme').value = theme
  await nextTick()
}

const nextFrame = () => {
  const due = [...callbacks.values()]
  callbacks.clear()
  due.forEach((callback) => callback(performance.now()))
}

const pixelsOf = (frame) => Array.from({ length: frame.length / 4 }, (_, i) => [...frame.subarray(i * 4, i * 4 + 4)])

beforeEach(() => {
  frames = []
  callbacks = new Map()
  observer = null
  let lastId = 0

  // happy-dom has no canvas, so record what would be drawn.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({
    createImageData: (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
    putImageData: ({ data }) => frames.push(data.slice()),
    drawImage: () => {},
  }))
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    callbacks.set(++lastId, callback)
    return lastId
  })
  vi.stubGlobal('cancelAnimationFrame', (id) => callbacks.delete(id))
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback) {
      observer = this
      this.show = (isIntersecting) => callback([{ isIntersecting }])
      this.observe = vi.fn()
      this.disconnect = vi.fn()
    }
  })

  mockSystemTheme('light')
  document.documentElement.dataset.theme = 'light'
  setColors(LIGHT)
})

describe('FluidCanvas', () => {
  const WIDTH = 32, HEIGHT = 20
  const mountFluid = () => {
    // Keeps the walker on a straight line to the right.
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    return mount(FluidCanvas, { props: { gridWidth: WIDTH, gridHeight: HEIGHT } })
  }

  it('draws one settled still frame for reduced motion', () => {
    mockSystemTheme('light', { reduceMotion: true })
    mountFluid()
    expect(frames).toHaveLength(1)
    expect(callbacks.size).toBe(0)

    // The walker starts at the left, so ink this far right took many steps.
    const farRight = pixelsOf(frames[0])[WIDTH * (HEIGHT / 2) + WIDTH - 4]
    expect(farRight[0]).toBeLessThan(200)
  })

  it('recolors the same ink when the theme changes, without a running animation', async () => {
    mockSystemTheme('light', { reduceMotion: true })
    mountFluid()
    await switchTo('dark', DARK)
    expect(frames).toHaveLength(2)

    // Black ink on white gives the amount of ink in each pixel. In the dark
    // it should be green light on black, with a paler core where it's dense.
    const [light, dark] = frames.map(pixelsOf)
    const errors = dark.map(([red, green], i) => {
      const ink = 1 - light[i][0] / 255
      const core = 45 * ink ** 4
      return Math.max(Math.abs(red - core), Math.abs(green - Math.min(255, 255 * ink + core)))
    })
    expect(Math.max(...errors)).toBeLessThan(2)
    expect(Math.max(...dark.map(([, green]) => green))).toBeGreaterThan(100)
  })

  it('animates only while it is on screen in a visible tab', () => {
    const wrapper = mountFluid()
    expect(observer.observe).toHaveBeenCalledWith(wrapper.get('canvas').element)
    nextFrame()
    nextFrame()
    expect(frames).toHaveLength(2)
    expect(frames[1]).not.toEqual(frames[0])

    observer.show(false)
    nextFrame()
    expect(frames).toHaveLength(2)

    observer.show(true)
    nextFrame()
    expect(frames).toHaveLength(3)

    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    nextFrame()
    expect(frames).toHaveLength(3)
  })

  it('stirs in ink where the pointer moves', () => {
    const canvas = mountFluid().get('canvas').element
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 50, width: 320, height: 200 })
    canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: 100 + 240, clientY: 50 + 150 }))
    nextFrame()

    const [red, green] = pixelsOf(frames[0])[WIDTH * 15 + 24]
    expect(red).toBeGreaterThan(250)
    expect(green).toBeLessThan(150)
  })

  it('stops animating and observing on unmount', () => {
    const wrapper = mountFluid()
    nextFrame()
    expect(callbacks.size).toBe(1)

    wrapper.unmount()
    expect(callbacks.size).toBe(0)
    expect(observer.disconnect).toHaveBeenCalledOnce()
  })
})

describe('DemoRndWalk', () => {
  const trail = (frame) => pixelsOf(frame).flatMap((pixel, i) => (pixel[3] ? [{ i, color: pixel.slice(0, 3) }] : []))
  const mountWalk = () => {
    const wrapper = mount(DemoRndWalk)
    const [stop, refresh, start] = wrapper.findAll('button')
    return { wrapper, stop, refresh, start }
  }

  it('recolors the trail so far when the theme changes', async () => {
    const { stop } = mountWalk()
    nextFrame()
    await stop.trigger('click')
    const before = trail(frames.at(-1))
    expect(before.length).toBeGreaterThan(0)
    expect(before.every(({ color }) => color.join() === '16,32,48')).toBe(true)

    await switchTo('dark', DARK)
    expect(frames).toHaveLength(2)
    expect(trail(frames.at(-1))).toEqual(before.map(({ i }) => ({ i, color: [160, 176, 192] })))
  })

  it('draws new steps in the new color', async () => {
    mountWalk()
    await switchTo('dark', DARK)
    nextFrame()
    const colors = trail(frames.at(-1)).map(({ color }) => color.join())
    expect(new Set(colors)).toEqual(new Set(['160,176,192']))
  })

  it('waits for Start with reduced motion', async () => {
    mockSystemTheme('light', { reduceMotion: true })
    const { start, stop } = mountWalk()
    await nextTick()
    expect(callbacks.size).toBe(0)
    expect(stop.attributes('disabled')).toBeDefined()

    await start.trigger('click')
    nextFrame()
    expect(frames).toHaveLength(1)
    expect(start.attributes('disabled')).toBeDefined()
  })

  it('stops, and clears the trail and runs again on Refresh', async () => {
    const { stop, refresh } = mountWalk()
    await nextTick()
    nextFrame()
    await stop.trigger('click')
    expect(callbacks.size).toBe(0)

    await refresh.trigger('click')
    expect(trail(frames.at(-1))).toEqual([])
    expect(callbacks.size).toBe(1)
  })

  it('stops animating on unmount', () => {
    const { wrapper } = mountWalk()
    expect(callbacks.size).toBe(1)
    wrapper.unmount()
    expect(callbacks.size).toBe(0)
  })
})

describe('DemoFluids', () => {
  const mountDemo = () => {
    const wrapper = mount(DemoFluids, { global: { stubs: { FluidCanvas: true } } })
    return { wrapper, fluid: () => wrapper.findComponent(FluidCanvas) }
  }

  it('starts at 128×40 and changes to the chosen grid', async () => {
    const { wrapper, fluid } = mountDemo()
    expect(fluid().props()).toEqual({ gridWidth: 128, gridHeight: 40 })
    const before = fluid().element

    await wrapper.findAll('input')[2].setValue()
    expect(fluid().props()).toEqual({ gridWidth: 192, gridHeight: 60 })
    expect(fluid().element).not.toBe(before)
  })

  it('starts a fresh simulation on Reset', async () => {
    const { wrapper, fluid } = mountDemo()
    const before = fluid().element
    await wrapper.get('button').trigger('click')
    expect(fluid().element).not.toBe(before)
    expect(fluid().props()).toEqual({ gridWidth: 128, gridHeight: 40 })
  })
})
