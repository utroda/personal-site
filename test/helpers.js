import { vi } from 'vitest'

// Browsers throw on any access to localStorage when the visitor blocks it.
export const blockStorage = () => {
  vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('The operation is insecure.', 'SecurityError')
  })
}

// Stand in for the system's color scheme, with a switch to change it, and for
// its reduced-motion setting.
export const mockSystemTheme = (initial, { reduceMotion = false } = {}) => {
  let system = initial
  const listeners = new Set()

  vi.stubGlobal('matchMedia', (query) => ({
    get matches() {
      if (query === '(prefers-reduced-motion: reduce)') return reduceMotion
      return query === '(prefers-color-scheme: dark)' && system === 'dark'
    },
    addEventListener: (type, listener) => type === 'change' && listeners.add(listener),
    removeEventListener: (type, listener) => type === 'change' && listeners.delete(listener),
  }))

  return {
    listeners,
    change: (next) => {
      system = next
      listeners.forEach((listener) => listener())
    },
  }
}

// The part of Nuxt Content's query builder the server routes use, running over
// plain objects. It really filters, sorts and picks, so a route that stops
// asking for something stops getting it.
export const mockPosts = (posts) => {
  const query = (rows) => ({
    where: (field, operator, value) => {
      if (operator !== '=') throw new Error(`Unsupported operator: ${operator}`)
      return query(rows.filter((row) => row[field] === value))
    },
    order: (field, direction) => {
      const sorted = rows.toSorted((a, b) => String(a[field] ?? '').localeCompare(String(b[field] ?? '')))
      return query(direction === 'DESC' ? sorted.reverse() : sorted)
    },
    select: (...fields) => {
      const pick = (row) => Object.fromEntries(fields.map((field) => [field, row[field]]))
      return { ...query(rows), all: async () => rows.map(pick), order: (...args) => query(rows).order(...args).select(...fields) }
    },
    all: async () => rows,
  })

  vi.stubGlobal('queryCollection', (event, name) => {
    if (name !== 'posts') throw new Error(`Unknown collection: ${name}`)
    return query(posts.map((post) => ({ draft: false, ...post })))
  })
}
