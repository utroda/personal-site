// Framework-free theme helpers. nuxt.config.ts imports this file too, so
// nothing here may touch the DOM until it's called.

export const THEME_KEY = 'theme'
export const DARK_QUERY = '(prefers-color-scheme: dark)'

// Runs inline in <head> before the first paint, so the right theme is on
// <html> before anything is drawn. localStorage throws when it's blocked.
export const themeScript = `(function () {
  var theme
  try { theme = localStorage.getItem('${THEME_KEY}') } catch (e) {}
  if (theme !== 'light' && theme !== 'dark') theme = matchMedia('${DARK_QUERY}').matches ? 'dark' : 'light'
  document.documentElement.dataset.theme = theme
})()`

// The visitor's saved theme, or null when they haven't chosen one.
export const readChoice = () => {
  try {
    const choice = localStorage.getItem(THEME_KEY)
    return choice === 'light' || choice === 'dark' ? choice : null
  } catch {
    return null
  }
}

export const saveChoice = (theme) => {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Storage is blocked: the choice still holds until the page is reloaded.
  }
}

// Read an opaque color token from main.css as [r, g, b]. Going through a
// canvas context normalises whatever the CSS minifier wrote to #rrggbb.
export const readRgb = (token) => {
  const context = document.createElement('canvas').getContext('2d')
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  return [1, 3, 5].map((start) => parseInt(context.fillStyle.slice(start, start + 2), 16))
}
