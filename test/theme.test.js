import { describe, expect, it, vi } from 'vitest'
import { readChoice, readRgb, saveChoice, themeScript } from '~/lib/theme'
import { blockStorage, mockSystemTheme } from './helpers'

describe('saved choice', () => {
  it('is null until the visitor chooses', () => {
    expect(readChoice()).toBeNull()
  })

  it.each(['light', 'dark'])('reads back %s', (theme) => {
    saveChoice(theme)
    expect(localStorage.getItem('theme')).toBe(theme)
    expect(readChoice()).toBe(theme)
  })

  it('ignores a value that is not a theme', () => {
    localStorage.setItem('theme', 'sepia')
    expect(readChoice()).toBeNull()
  })

  it('does not throw when storage is blocked', () => {
    blockStorage()
    expect(() => saveChoice('dark')).not.toThrow()
    expect(readChoice()).toBeNull()
  })
})

describe('themeScript', () => {
  // The script is inlined in <head> as text, so run it as text.
  const run = () => {
    new Function(themeScript)()
    return document.documentElement.dataset.theme
  }

  it.each(['light', 'dark'])('follows a %s system without a saved choice', (system) => {
    mockSystemTheme(system)
    expect(run()).toBe(system)
  })

  it('puts the saved choice ahead of the system', () => {
    mockSystemTheme('dark')
    saveChoice('light')
    expect(run()).toBe('light')

    mockSystemTheme('light')
    saveChoice('dark')
    expect(run()).toBe('dark')
  })

  it('follows the system when the saved value is not a theme', () => {
    mockSystemTheme('dark')
    localStorage.setItem('theme', 'sepia')
    expect(run()).toBe('dark')
  })

  it('follows the system when storage is blocked', () => {
    mockSystemTheme('dark')
    blockStorage()
    expect(run()).toBe('dark')
  })
})

describe('readRgb', () => {
  it('reads a color token as red, green and blue', () => {
    // happy-dom has no canvas; this one keeps the color as it's written.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillStyle: '#000000' })
    document.documentElement.style.setProperty('--ow-test', '#1a2bff')
    expect(readRgb('--ow-test')).toEqual([26, 43, 255])
  })
})
