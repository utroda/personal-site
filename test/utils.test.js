import { describe, expect, it, vi } from 'vitest'
import { formatDate, isoDate, published, readingTime } from '~/utils'

const NOT_DATES = [undefined, null, '', 'soon', '28-11-2026', '2026']

describe('formatDate', () => {
  it('formats a frontmatter date', () => {
    expect(formatDate('2026-11-28')).toBe('Nov 28, 2026')
    expect(formatDate('2026-1-5')).toBe('Jan 05, 2026')
  })

  it('keeps the calendar day for readers west of UTC', () => {
    expect(new Date(2026, 0, 1).getTimezoneOffset()).toBeGreaterThan(0)
    expect(formatDate('2026-01-01')).toBe('Jan 01, 2026')
    expect(formatDate('2026-01-01T00:00:00.000Z')).toBe('Jan 01, 2026')
  })

  it('accepts other format options', () => {
    expect(formatDate('2026-01-01', { month: 'short', year: 'numeric' })).toBe('Jan 2026')
  })

  it.each(NOT_DATES)('returns an empty string for %j', (value) => {
    expect(formatDate(value)).toBe('')
  })
})

describe('isoDate', () => {
  it('returns YYYY-MM-DD for dates and timestamps', () => {
    expect(isoDate('2026-11-28')).toBe('2026-11-28')
    expect(isoDate('2026-1-5')).toBe('2026-01-05')
    expect(isoDate('2026-11-28T23:59:59.000Z')).toBe('2026-11-28')
  })

  it.each(NOT_DATES)('returns an empty string for %j', (value) => {
    expect(isoDate(value)).toBe('')
  })
})

describe('readingTime', () => {
  const words = (count) => Array(count).fill('word').join(' ')
  const body = (...nodes) => ({ type: 'minimark', value: nodes })

  it('rounds to the nearest minute at 230 words a minute', () => {
    expect(readingTime(body(['p', {}, words(460)]))).toBe(2)
    expect(readingTime(body(['p', {}, words(570)]))).toBe(2)
    expect(readingTime(body(['p', {}, words(580)]))).toBe(3)
  })

  it('accepts another reading speed', () => {
    expect(readingTime(body(['p', {}, words(500)]), 100)).toBe(5)
  })

  it('counts nested text, but not tags, props or extra whitespace', () => {
    const nested = body(
      words(1),
      ['p', { title: words(50) }, `  ${words(1)} \n\n `, ['strong', {}, words(1), ['em', {}, words(1)]]],
    )
    expect(readingTime(nested, 1)).toBe(4)
  })

  it.each([undefined, null, {}, { value: [] }])('is at least a minute for %j', (empty) => {
    expect(readingTime(empty)).toBe(1)
  })
})

describe('published', () => {
  const createQuery = () => ({ where: vi.fn(() => 'without drafts') })

  it('leaves drafts out of builds', () => {
    const query = createQuery()
    expect(published(query)).toBe('without drafts')
    expect(query.where).toHaveBeenCalledExactlyOnceWith('draft', '=', false)
  })

  it('keeps drafts in nuxt dev', () => {
    vi.stubGlobal('__NUXT_DEV__', true)
    const query = createQuery()
    expect(published(query)).toBe(query)
    expect(query.where).not.toHaveBeenCalled()
  })
})
