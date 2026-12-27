<template>
  <figure class="mermaid-diagram" :class="{ 'is-ready': svg, 'has-error': error }">
    <div v-if="svg" class="canvas" v-html="svg" />
    <pre v-else-if="error" class="fallback">{{ code }}</pre>
    <div v-else class="placeholder" aria-hidden="true" />
  </figure>
</template>

<script setup>
// Renders a ```mermaid fence on the client. Mermaid is large, so it's only
// imported on pages that actually contain a diagram. Colors and fonts are
// read from the --ow-* tokens in main.css, so diagrams follow the theme.
const props = defineProps({
  code: { type: String, required: true },
})

const svg = ref('')
const error = ref(false)
const id = `mermaid-${useId().replace(/[^\w-]/g, '')}`

const { theme } = useTheme()

const token = (styles, name) => styles.getPropertyValue(name).trim()

let latestRun = 0

async function draw() {
  // Only the newest run may finish: the theme can change mid-render.
  const run = ++latestRun
  try {
    const { default: mermaid } = await import('mermaid')

    // Mermaid measures labels as it lays out, so wait for Inter to load.
    await document.fonts.ready
    if (run !== latestRun) return

    const styles = getComputedStyle(document.documentElement)
    const t = (name) => token(styles, name)

    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      fontFamily: t('--ow-font-body'),
      flowchart: {
        curve: 'monotoneX',
        padding: 10,
        nodeSpacing: 22,
        rankSpacing: 36,
        diagramPadding: 4,
        subGraphTitleMargin: { top: 4, bottom: 4 },
      },
      themeVariables: {
        darkMode: theme.value === 'dark',
        fontFamily: t('--ow-font-body'),
        fontSize: '13px',
        background: t('--ow-surface'),
        textColor: t('--ow-ink'),

        // Nodes: surface cards with a hairline, like the demo frames.
        primaryColor: t('--ow-surface'),
        primaryTextColor: t('--ow-ink'),
        primaryBorderColor: t('--ow-line-strong'),
        mainBkg: t('--ow-surface'),
        nodeBorder: t('--ow-line-strong'),

        // Subgraphs: soft pine panels.
        clusterBkg: t('--ow-accent-soft'),
        clusterBorder: 'transparent',
        titleColor: t('--ow-accent'),

        // Edges and their labels.
        lineColor: t('--ow-muted'),
        edgeLabelBackground: t('--ow-accent-soft'),

        secondaryColor: t('--ow-accent-soft'),
        tertiaryColor: t('--ow-ground'),
      },
    })

    // A new id each time: Mermaid removes any element that already has it,
    // which would blank the diagram on screen while the next one renders.
    const result = await mermaid.render(`${id}-${run}`, props.code)
    if (run === latestRun) svg.value = result.svg
  } catch (err) {
    console.error('[mermaid]', err)
    error.value = true
  }
}

onMounted(() => {
  draw()
  watch(theme, draw)
})
</script>

<style>
/* Global on purpose: Mermaid measures labels in a detached element outside
   this component, so the secondary line must be styled there too. */
.mermaid-sub {
  display: block;
  margin-top: 2px;
  font: 11px/1.3 var(--ow-font-mono);
  color: var(--ow-muted);
}
</style>

<style scoped>
.mermaid-diagram {
  margin: 0 0 28px;
  padding: 24px;
  background: var(--ow-surface);
  border: 1px solid var(--ow-line);
  border-radius: 14px;
  overflow-x: auto;
}

.canvas :deep(svg) {
  margin: 0 auto;
  height: auto;
}

/* Nodes get the site's rounded corners. */
.canvas :deep(.node rect) {
  rx: 8px;
  ry: 8px;
}

/* Edge labels are secondary text. */
.canvas :deep(.edgeLabel),
.canvas :deep(.edgeLabel span) {
  color: var(--ow-muted);
  font-size: 12px;
}

/* On a phone a wide flowchart would shrink until it's unreadable, so keep a
   floor and let the frame scroll sideways instead of the page. */
@media (max-width: 640px) {
  .mermaid-diagram {
    padding: 16px;
  }

  .canvas :deep(svg) {
    min-width: 560px;
  }
}

.placeholder {
  min-height: 240px;
}

.fallback {
  margin: 0;
  font: 13px/1.6 var(--ow-font-mono);
  color: var(--ow-muted);
  white-space: pre;
}
</style>
