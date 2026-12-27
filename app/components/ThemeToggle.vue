<script setup>
defineProps({
  isDark: { type: Boolean, required: true },
})
defineEmits(['toggle'])
</script>

<template>
  <button type="button" class="theme-toggle" aria-label="Dark theme" :aria-pressed="isDark" @click="$emit('toggle')">
    <!-- Both icons render and CSS picks one from <html data-theme>, so the
         right one shows before hydration. -->
    <svg class="moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
    <svg class="sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  </button>
</template>

<style scoped>
.theme-toggle {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--ow-line);
  border-radius: 999px;
  background: var(--ow-surface);
  color: var(--ow-muted);
  cursor: pointer;
}
.theme-toggle:hover { border-color: var(--ow-accent); color: var(--ow-accent); }

.sun { display: none; }
:root[data-theme='dark'] .sun { display: block; }
:root[data-theme='dark'] .moon { display: none; }
</style>
