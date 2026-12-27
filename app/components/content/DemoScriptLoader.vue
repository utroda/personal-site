<template>
  <div class="demo">
    <div class="controls">
      <div class="label">Simulated load order</div>
      <div class="buttons">
        <button type="button" @click="startComparison">Start comparison</button>
        <button type="button" :disabled="!logs.length" @click="clearLogs">Clear</button>
      </div>
    </div>

    <div ref="logContainer" class="log-container" role="log" aria-live="polite">
      <div v-if="!logs.length" class="empty">Press “Start comparison” to simulate each loading strategy.</div>
      <div v-for="(log, index) in logs" :key="index" :class="['log', log.category]">
        <span class="timestamp">{{ log.time }}</span>
        <span>{{ log.message }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, onBeforeUnmount } from 'vue'

const logs = ref([])
const logContainer = ref(null)
let timers = []

// Safari only shipped requestIdleCallback recently; fall back to a timeout.
const onIdle = (callback) =>
  typeof window.requestIdleCallback === 'function'
    ? window.requestIdleCallback(callback)
    : later(callback, 1)

// setTimeout that is cancelled by Clear or unmount, so a stale run
// can't keep writing into the log.
const later = (callback, delay) => {
  timers.push(setTimeout(callback, delay))
}

const addLog = (message, category = '') => {
  logs.value.push({
    message,
    time: new Date().toLocaleTimeString(),
    category,
  })

  nextTick(() => {
    if (logContainer.value) {
      logContainer.value.scrollTop = logContainer.value.scrollHeight
    }
  })
}

// Simulated script loading with delay
const createDelayedScript = (message, delay) =>
  new Promise((resolve) => {
    later(() => {
      addLog(message)
      resolve()
    }, delay)
  })

const loadRegularScript = async () => {
  addLog('Starting regular script load', 'regular')
  await createDelayedScript('Regular script downloaded and executed', 1000)
}

const loadAsyncScript = () => {
  addLog('Starting async script load', 'async')
  later(async () => {
    await createDelayedScript('Async script downloaded', 800)
    addLog('Async script executed', 'async')
  }, 0)
}

const loadDeferScript = () => {
  addLog('Starting defer script load', 'defer')
  later(async () => {
    await createDelayedScript('Defer script downloaded', 1200)
    addLog('Defer script executed (after HTML parse)', 'defer')
  }, 0)
}

const loadComponentScript = () => {
  addLog('Vue component mounted, waiting for idle time', 'component')

  later(() => {
    addLog('Script downloaded by Vue component', 'component')

    onIdle(async () => {
      await createDelayedScript('Vue component executed script (during idle time)', 100)
      addLog('Vue component finished processing', 'component')
    })
  }, 1500)
}

const startComparison = () => {
  clearLogs()
  addLog('Starting simultaneous loading comparison...')

  loadRegularScript()
  loadAsyncScript()
  loadDeferScript()
  loadComponentScript()
}

const clearLogs = () => {
  timers.forEach(clearTimeout)
  timers = []
  logs.value = []
}

onBeforeUnmount(clearLogs)
</script>

<style scoped>
.demo {
  margin: 0 0 28px;
  padding: 20px;
  background: var(--ow-surface);
  border: 1px solid var(--ow-line);
  border-radius: var(--ow-radius);
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.label {
  margin: 0;
  font: 12px var(--ow-font-mono);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ow-muted);
}

.buttons { display: flex; flex-wrap: wrap; gap: 8px; }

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

.log-container {
  height: 300px;
  margin-top: 16px;
  padding: 8px;
  overflow-y: auto;
  border: 1px solid var(--ow-line);
  border-radius: 8px;
  background: var(--ow-ground);
  font: 13px/1.5 var(--ow-font-mono);
}

.empty { margin: 8px; color: var(--ow-muted); }

.log {
  display: flex;
  gap: 12px;
  margin: 0 0 4px;
  padding: 6px 10px;
  border-left: 3px solid var(--ow-line);
  border-radius: 0 6px 6px 0;
  background: var(--ow-surface);
}
.log.regular { border-left-color: var(--ow-sunset); background: var(--ow-sunset-soft); }
.log.async { border-left-color: var(--ow-accent); background: var(--ow-accent-soft); }
.log.defer { border-left-color: var(--ow-lake); background: var(--ow-lake-soft); }
.log.component { border-left-color: var(--ow-sand); background: var(--ow-sand-soft); }

.timestamp { flex: none; color: var(--ow-muted); }
</style>
