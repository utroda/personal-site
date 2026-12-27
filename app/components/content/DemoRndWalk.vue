<script setup>
import { useRafFn, noop } from '@vueuse/core'
import { readRgb } from '~/lib/theme'

const SIZE = 400              // canvas size in CSS and canvas pixels
const PIXELS_PER_FRAME = 10

const { theme } = useTheme()
const canvasEl = ref(null)
const isRunning = ref(false)
const func = {
  start: noop,
  stop: noop,
  refresh: noop,
}

onMounted(() => {
  const ctx = canvasEl.value.getContext('2d')
  canvasEl.value.width = SIZE
  canvasEl.value.height = SIZE

  const cx = SIZE / 2
  const cy = SIZE / 2
  const imgData = ctx.createImageData(SIZE, SIZE)
  let ink = readRgb('--ow-accent')

  // Recolor the trail so far, so it stays visible on the new background.
  watch(theme, () => {
    ink = readRgb('--ow-accent')
    for (let i = 0; i < imgData.data.length; i += 4) {
      if (imgData.data[i + 3]) imgData.data.set(ink, i)
    }
    ctx.putImageData(imgData, 0, 0)
  })

  const draw = (_x, _y) => {
    let x = _x % SIZE
    let y = _y % SIZE
    if (x < 0) x += SIZE
    if (y < 0) y += SIZE

    // RGBA, 4 bytes per pixel
    const pixelIndex = (y * SIZE + x) * 4
    imgData.data[pixelIndex] = ink[0]
    imgData.data[pixelIndex + 1] = ink[1]
    imgData.data[pixelIndex + 2] = ink[2]
    imgData.data[pixelIndex + 3] = 255
  }

  let lastX = 0
  let lastY = 0

  const genPixels = () => {
    const x = lastX + (Math.random() - 0.5) * 8
    const y = lastY + (Math.random() - 0.5) * 8
    draw(Math.round(cx + x), Math.round(cy - y))
    lastX = x
    lastY = y
  }

  const loop = () => {
    for (let i = 0; i < PIXELS_PER_FRAME; i++) genPixels()
    ctx.putImageData(imgData, 0, 0)
  }

  // Reduced motion: wait for the reader to press Start.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const controls = useRafFn(loop, { immediate: !reduceMotion })
  isRunning.value = !reduceMotion

  func.start = () => { controls.resume(); isRunning.value = true }
  func.stop = () => { controls.pause(); isRunning.value = false }
  func.refresh = () => {
    imgData.data.fill(0)
    ctx.putImageData(imgData, 0, 0)
    lastX = 0
    lastY = 0
    func.start()
  }
})
</script>

<template>
  <div class="demo">
    <canvas
      ref="canvasEl"
      class="canvas"
      role="img"
      aria-label="A random walk: a single point wanders from the centre, leaving a trail of green pixels"
    ></canvas>
    <div class="controls">
      <button type="button" :disabled="!isRunning" @click="func.stop()">Stop</button>
      <button type="button" @click="func.refresh()">Refresh</button>
      <button type="button" :disabled="isRunning" @click="func.start()">Start</button>
    </div>
  </div>
</template>

<style scoped>
.demo {
  margin: 0 0 28px;
  padding: 20px;
  background: var(--ow-surface);
  border: 1px solid var(--ow-line);
  border-radius: var(--ow-radius);
}

.canvas {
  width: 100%;
  max-width: 400px;
  height: auto;
  aspect-ratio: 1;
  margin: 0 auto;
  border-radius: 8px;
  background: var(--ow-ground);
}

.controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
}

button {
  padding: 6px 12px;
  border: 1px solid var(--ow-line);
  border-radius: 999px;
  background: var(--ow-ground);
  color: var(--ow-ink);
  font: 13px var(--ow-font-mono);
  cursor: pointer;
}
button:hover:not(:disabled) { border-color: var(--ow-accent); color: var(--ow-accent); }
button:disabled { opacity: 0.45; cursor: default; }
</style>
