import { describe, expect, it } from 'vitest'
import { createFluid } from '~/lib/stableFluids'

const createTestFluid = () => createFluid({ width: 32, height: 24 })

// Every interior cell of a dye as { x, y, value }.
const cells = (fluid, dye) =>
  Array.from({ length: fluid.width * fluid.height }, (_, i) => {
    const x = i % fluid.width, y = Math.floor(i / fluid.width)
    return { x, y, value: fluid.sample(dye, x, y) }
  })

const total = (fluid, dye) => cells(fluid, dye).reduce((sum, { value }) => sum + value, 0)

// Horizontal middle of a dye, weighted by how much is in each cell.
const centerX = (fluid, dye) =>
  cells(fluid, dye).reduce((sum, { x, value }) => sum + x * value, 0) / total(fluid, dye)

const run = (fluid, steps) => {
  for (let i = 0; i < steps; i++) fluid.step()
}

describe('createFluid', () => {
  it('starts empty and stays empty', () => {
    const fluid = createTestFluid()
    run(fluid, 5)
    expect(total(fluid, 'walker')).toBe(0)
    expect(total(fluid, 'pointer')).toBe(0)
  })

  it('adds a soft blob to the named dye only', () => {
    const fluid = createTestFluid()
    fluid.splat(16, 12, 0, 0, 'walker', 0.5)

    // splat counts cells from 1, sample from 0.
    const middle = fluid.sample('walker', 15, 11)
    const edge = fluid.sample('walker', 17, 11)
    expect(middle).toBeCloseTo(0.5)
    expect(edge).toBeGreaterThan(0)
    expect(edge).toBeLessThan(middle)
    expect(fluid.sample('walker', 19, 11)).toBe(0)
    expect(total(fluid, 'pointer')).toBe(0)
  })

  it('caps samples at 1 however much dye is added', () => {
    const fluid = createTestFluid()
    for (let i = 0; i < 10; i++) fluid.splat(16, 12, 0, 0, 'walker', 1)
    expect(fluid.sample('walker', 15, 11)).toBe(1)
  })

  it('clips a splat at the edge instead of wrapping to the other side', () => {
    const fluid = createTestFluid()
    fluid.splat(fluid.width, fluid.height, 0, 0, 'walker', 0.5)
    expect(fluid.sample('walker', fluid.width - 1, fluid.height - 1)).toBeCloseTo(0.5)
    expect(cells(fluid, 'walker').filter(({ x, value }) => x < 16 && value > 0)).toEqual([])
  })

  it('ignores a splat outside the grid', () => {
    const fluid = createTestFluid()
    // Left of the grid but level with it: unchecked, this lands in other rows.
    fluid.splat(-20, 12, 50, 50, 'walker')
    run(fluid, 1)
    expect(total(fluid, 'walker')).toBe(0)
  })

  it('fades each dye at its own rate', () => {
    const fluid = createFluid({ width: 32, height: 24, dyes: { slow: 0.9, fast: 0.5 } })
    fluid.splat(16, 12, 0, 0, 'slow', 0.8)
    fluid.splat(16, 12, 0, 0, 'fast', 0.8)
    run(fluid, 2)
    expect(fluid.sample('slow', 15, 11)).toBeCloseTo(0.8 * 0.9 ** 2)
    expect(fluid.sample('fast', 15, 11)).toBeCloseTo(0.8 * 0.5 ** 2)
  })

  it('carries dye in the direction of the force', () => {
    const right = createTestFluid(), left = createTestFluid()
    right.splat(16, 12, 60, 0, 'walker')
    left.splat(16, 12, -60, 0, 'walker')
    run(right, 10)
    run(left, 10)
    expect(centerX(right, 'walker')).toBeGreaterThan(16)
    expect(centerX(left, 'walker')).toBeLessThan(14)
  })

  it('sends fluid back around a push, because it cannot be compressed', () => {
    const fluid = createTestFluid()
    fluid.splat(16, 12, 120, 0, 'walker', 0)
    // Beside the push and out of its reach, so only the return flow moves it.
    fluid.splat(16, 20, 0, 0, 'pointer', 0.5, 2)
    const before = centerX(fluid, 'pointer')
    run(fluid, 10)
    expect(centerX(fluid, 'pointer')).toBeLessThan(before - 0.05)
  })

  it('stays stable under a hard push into a wall', () => {
    const fluid = createTestFluid()
    for (let i = 0; i < 60; i++) {
      fluid.splat(30, 12, 5000, 3000, 'walker')
      fluid.step()
    }
    const values = cells(fluid, 'walker').map(({ value }) => value)
    expect(values.every((value) => value >= 0 && value <= 1)).toBe(true)
    expect(total(fluid, 'walker')).toBeGreaterThan(0)
  })
})
