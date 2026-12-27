<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { createFluid } from '~/lib/stableFluids'
import { readRgb } from '~/lib/theme'

const props = defineProps({
  gridWidth: { type: Number, default: 128 },
  gridHeight: { type: Number, default: 40 },
})

const WALKER_SPEED = 0.45   // grid cells per step
const WALKER_FORCE = 40     // velocity added along the walker's heading
const POINTER_FORCE = 50    // velocity added per grid cell of pointer movement
const SETTLE_STEPS = 300    // steps to run before the reduced-motion still frame
const GLOW_CORE = 45        // extra light where glowing ink is densest, 0..255

const { theme } = useTheme()
const canvas = ref(null)
let frameId = 0
let observer = null
let isOnScreen = true
let pointer = null

const readPalette = () => ({
  ground: readRgb('--ow-ground'),
  walker: readRgb('--ow-fluid-walker'),
  pointer: readRgb('--ow-fluid-pointer'),
  isGlowing: theme.value === 'dark',
})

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
  let palette = readPalette()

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
    const { ground, walker: walkerRgb, pointer: pointerRgb, isGlowing } = palette
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const walkerInk = fluid.sample('walker', x, y)
        const pointerInk = fluid.sample('pointer', x, y)
        // On paper, ink covers the ground. In the dark it adds light on top of
        // it, with a paler core where it's dense, so it looks lit from within.
        // The pixel array clamps anything over 255.
        const bare = isGlowing ? 1 : Math.max(0, 1 - walkerInk - pointerInk)
        const core = isGlowing ? GLOW_CORE * Math.min(1, walkerInk + pointerInk) ** 4 : 0
        const offset = (x + width * y) * 4
        for (let channel = 0; channel < 3; channel++) {
          pixels[offset + channel] =
            ground[channel] * bare + walkerRgb[channel] * walkerInk + pointerRgb[channel] * pointerInk + core
        }
        pixels[offset + 3] = 255
      }
    }
    gridContext.putImageData(image, 0, 0)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(gridCanvas, 0, 0, canvas.value.width, canvas.value.height)
  }

  // Recolor the ink that's already there, even when no frames are running.
  watch(theme, () => {
    palette = readPalette()
    render()
  })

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
