import { DARK_QUERY, readChoice, saveChoice } from '~/lib/theme'

// The current theme, shared by the header toggle and everything that draws
// with colors in JavaScript. The inline script in <head> has already put the
// theme on <html>; the state catches up on mount so hydration matches the
// server's markup.
export const useTheme = () => {
  const theme = useState('theme', () => 'light')
  let systemQuery = null

  // Set the attribute first, so watchers of `theme` read the new CSS colors.
  const apply = (value) => {
    document.documentElement.dataset.theme = value
    theme.value = value
  }

  const followSystem = () => {
    if (!readChoice()) apply(systemQuery.matches ? 'dark' : 'light')
  }

  const toggleTheme = () => {
    const next = theme.value === 'dark' ? 'light' : 'dark'
    apply(next)
    saveChoice(next)
  }

  onMounted(() => {
    theme.value = document.documentElement.dataset.theme
    systemQuery = window.matchMedia(DARK_QUERY)
    systemQuery.addEventListener('change', followSystem)
  })

  onBeforeUnmount(() => {
    systemQuery?.removeEventListener('change', followSystem)
  })

  return { theme, toggleTheme }
}
