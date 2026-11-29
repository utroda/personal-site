<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createFluid } from '~/lib/stableFluids'

const props = defineProps({
  accent: { type: String, default: '#1E6B52' },   // random-walk ink
  stir: { type: String, default: '#C2531F' },     // pointer ink
  ground: { type: String, default: '#F5F6F3' },
  gridWidth: { type: Number, default: 128 },
  gridHeight: { type: Number, default: 40 },
})

const WALKER_SPEED = 0.45   // grid cells per step
const WALKER_FORCE = 40     // velocity added along the walker's heading
const POINTER_FORCE = 50    // velocity added per grid cell of pointer movement
const SETTLE_STEPS = 300    // steps to run before the reduced-motion still frame

const canvas = ref(null)
let frameId = 0
let observer = null
let isOnScreen = true
let pointer = null

const hexToRgb = (hex) => {
  const digits = hex.replace('#', '')
  return [0, 2, 4].map((start) => parseInt(digits.slice(start, start + 2), 16))
}

function onPointerMove(event) {
  const rect = event.currentTarget.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * props.gridWidth + 1
  const y = ((event.clientY - rect.top) / rect.height) * props.gridHeight + 1
  pointer = {
    x, y,
    deltaX: pointer ? x - pointer.x : 0,
    deltaY: pointer ? y - pointer.y : 0,
    isFresh: true,
  }
}

function onPointerLeave() {
  pointer = null
}

onMounted(() => {
  const context = canvas.value.getContext('2d')
  const fluid = createFluid({ width: props.gridWidth, height: props.gridHeight })
  const { width, height } = fluid

  // Render at grid resolution, then let the browser upscale smoothly.
  const gridCanvas = document.createElement('canvas')
  gridCanvas.width = width
  gridCanvas.height = height
  const gridContext = gridCanvas.getContext('2d')
  const image = gridContext.createImageData(width, height)
  const groundRgb = hexToRgb(props.ground)
  const walkerRgb = hexToRgb(props.accent)
  const pointerRgb = hexToRgb(props.stir)

  // A random walker seeds the ink so it moves without interaction.
  const walker = { x: 8, y: height / 2, heading: 0 }

  function update() {
    const drift = (Math.random() - 0.5) * 0.5
    const pullToCenter = (walker.y - height / 2) * 0.004
    walker.heading += drift - pullToCenter
    walker.x += Math.cos(walker.heading) * WALKER_SPEED
    walker.y += Math.sin(walker.heading) * WALKER_SPEED
    if (walker.x > width + 4) { walker.x = -2; walker.y = 6 + Math.random() * (height - 12) }
    if (walker.y < 3 || walker.y > height - 2) walker.heading = -walker.heading
    const forceX = Math.cos(walker.heading) * WALKER_FORCE
    const forceY = Math.sin(walker.heading) * WALKER_FORCE
    fluid.splat(walker.x, walker.y, forceX, forceY, 'walker', 0.35)

    if (pointer?.isFresh) {
      fluid.splat(pointer.x, pointer.y, pointer.deltaX * POINTER_FORCE, pointer.deltaY * POINTER_FORCE, 'pointer', 0.6)
      pointer.isFresh = false
    }
    fluid.step()
  }

  function render() {
    const pixels = image.data
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const walkerInk = fluid.sample('walker', x, y)
        const pointerInk = fluid.sample('pointer', x, y)
        const bare = Math.max(0, 1 - walkerInk - pointerInk)
        const offset = (x + width * y) * 4
        for (let channel = 0; channel < 3; channel++) {
          pixels[offset + channel] =
            groundRgb[channel] * bare + walkerRgb[channel] * walkerInk + pointerRgb[channel] * pointerInk
        }
        pixels[offset + 3] = 255
      }
    }
    gridContext.putImageData(image, 0, 0)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(gridCanvas, 0, 0, canvas.value.width, canvas.value.height)
  }

  // Reduced motion: settle the sim offscreen and show one still frame.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (let n = 0; n < SETTLE_STEPS; n++) update()
    render()
    return
  }

  // Only spend frames when the canvas is on screen and the tab is visible.
  observer = new IntersectionObserver(([entry]) => { isOnScreen = entry.isIntersecting })
  observer.observe(canvas.value)

  const loop = () => {
    if (isOnScreen && !document.hidden) { update(); render() }
    frameId = requestAnimationFrame(loop)
  }
  frameId = requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frameId)
  observer?.disconnect()
})
</script>

<template>
  <figure class="fluid">
    <canvas
      ref="canvas"
      width="960"
      height="300"
      role="img"
      aria-label="A fluid simulation: green ink drifts along a random walk, and moving the pointer stirs in orange ink"
      @pointermove="onPointerMove"
      @pointerleave="onPointerLeave"
    />
    <figcaption>
      <span>stable fluids · {{ gridWidth }}×{{ gridHeight }} grid · ink seeded by a random walk</span>
      <span>move through it →</span>
    </figcaption>
  </figure>
</template>

<style scoped>
.fluid { margin: 64px 0 0; }
canvas {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 5;
  border-radius: 12px;
  background: var(--ow-ground);
  touch-action: pan-y;
  cursor: crosshair;
}
figcaption {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  justify-content: space-between;
  font: 12px var(--ow-font-mono);
  color: var(--ow-muted);
}
@media (max-width: 560px) {
  figcaption { flex-direction: column; gap: 4px; }
}
</style>
