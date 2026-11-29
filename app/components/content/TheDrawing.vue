<script setup>
import { useResizeObserver, useDebounceFn } from '@vueuse/core'

const svgEl = ref(null)
const cols = ref(0)
const rows = ref(0)
const key = ref(0) // bumped to re-roll every dot

const SPACING = 12
const RADIUS = 2
const STYLES = ['normal', 'shaded', 'colored']

// Inset by the dot radius so edge dots aren't clipped.
const PADDING = RADIUS

const resizeDebounced = useDebounceFn((entries) => {
  const { width, height } = entries[0].contentRect
  rows.value = Math.round((height - 2 * PADDING) / SPACING)
  cols.value = Math.round((width - 2 * PADDING) / SPACING)
}, 500)

const handleRefresh = () => {
  key.value++
}

useResizeObserver(svgEl, resizeDebounced)
</script>

<template>
  <div class="drawing">
    <svg ref="svgEl" class="svg" aria-hidden="true">
      <g :transform="`translate(${PADDING}, ${PADDING})`">
        <g v-for="(col, index) in cols" :key="`${index}-${key}`">
          <circle
            v-for="(row, index2) in rows"
            :key="`${index2}-${key}`"
            :cx="index * SPACING"
            :cy="index2 * SPACING"
            :r="RADIUS"
            :class="['basic', STYLES[Math.floor(Math.random() * STYLES.length)]]"
          />
        </g>
      </g>
    </svg>
    <button type="button" class="refresh" aria-label="Redraw the dot pattern" @click="handleRefresh">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 30 30" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d="M 15 3 C 12.031398 3 9.3028202 4.0834384 7.2070312 5.875 A 1.0001 1.0001 0 1 0 8.5058594 7.3945312 C 10.25407 5.9000929 12.516602 5 15 5 C 20.19656 5 24.450989 8.9379267 24.951172 14 L 22 14 L 26 20 L 30 14 L 26.949219 14 C 26.437925 7.8516588 21.277839 3 15 3 z M 4 10 L 0 16 L 3.0507812 16 C 3.562075 22.148341 8.7221607 27 15 27 C 17.968602 27 20.69718 25.916562 22.792969 24.125 A 1.0001 1.0001 0 1 0 21.494141 22.605469 C 19.74593 24.099907 17.483398 25 15 25 C 9.80344 25 5.5490109 21.062074 5.0488281 16 L 8 16 L 4 10 z"
        />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.drawing {
  position: relative;
  width: 100%;
  height: 100px;
  margin: 0 0 28px;
  overflow: hidden;
}

.svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}

.basic { fill: var(--ow-line); transition: fill 0.2s ease; }
.shaded { fill: var(--ow-accent-soft); }
.colored { fill: var(--ow-accent); }

.refresh {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--ow-line);
  border-radius: 999px;
  background: var(--ow-surface);
  color: var(--ow-muted);
  cursor: pointer;
}
.refresh:hover { border-color: var(--ow-accent); color: var(--ow-accent); }
.refresh svg { display: block; }
</style>
