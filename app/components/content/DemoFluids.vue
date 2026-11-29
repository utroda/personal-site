<script setup>
// Demo wrapper for the stable fluids post. Changing the key remounts
// FluidCanvas, which builds a fresh solver: that's both "reset" and
// "resize" without the canvas component needing to know about either.
const sizes = [
  { label: '64×20', width: 64, height: 20 },
  { label: '128×40', width: 128, height: 40 },
  { label: '192×60', width: 192, height: 60 },
]

const size = ref(sizes[1])
const run = ref(0)
const key = computed(() => `${size.value.label}-${run.value}`)
</script>

<template>
  <div class="demo">
    <div class="controls">
      <fieldset>
        <legend>Grid</legend>
        <label v-for="s in sizes" :key="s.label">
          <input v-model="size" type="radio" name="fluid-grid" :value="s" />
          <span>{{ s.label }}</span>
        </label>
      </fieldset>
      <button type="button" @click="run++">Reset</button>
    </div>
    <FluidCanvas :key="key" :grid-width="size.width" :grid-height="size.height" />
  </div>
</template>

<style scoped>
.demo { margin: 0 0 28px; padding: 20px; background: var(--ow-surface); border: 1px solid var(--ow-line); border-radius: var(--ow-radius); }
.demo :deep(.fluid) { margin: 16px 0 0; }
.controls { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
fieldset { margin: 0; padding: 0; border: 0; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
legend { float: left; margin-right: 4px; font: 12px var(--ow-font-mono); letter-spacing: 0.06em; text-transform: uppercase; color: var(--ow-muted); }
label { position: relative; }
input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
label span, button {
  display: inline-block; padding: 6px 12px; border: 1px solid var(--ow-line); border-radius: 999px;
  background: var(--ow-ground); color: var(--ow-ink); font: 13px var(--ow-font-mono); cursor: pointer;
}
input:checked + span { background: var(--ow-accent-soft); border-color: var(--ow-accent); color: var(--ow-accent); }
input:focus-visible + span { outline: 2px solid var(--ow-accent); outline-offset: 2px; }
button:hover { border-color: var(--ow-accent); color: var(--ow-accent); }
</style>
