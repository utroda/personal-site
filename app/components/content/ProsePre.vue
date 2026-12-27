<template>
  <MermaidDiagram v-if="language === 'mermaid'" :code="code" />
  <div v-else class="code-container">
    <div v-if="filename" class="filename">
      {{ filename }}
    </div>
    <pre :class="$props.class"><slot /></pre>
  </div>
</template>

<script setup>
// Content v3 renders fenced code blocks through ProsePre (ProseCode is now
// inline `code`), and this component owns the <pre>; the slot is its <code>.
defineProps({
  code: { type: String, default: '' },
  language: { type: String, default: null },
  filename: { type: String, default: null },
  highlights: { type: Array, default: () => [] },
  meta: { type: String, default: null },
  class: { type: String, default: null },
})
</script>

<style scoped>
.code-container {
  margin: 0 0 28px;
  display: flex;
  flex-direction: column;
  background: var(--ow-code-ground);
  border-radius: 14px;
  overflow: hidden;
}

.filename {
  padding: 10px 20px;
  border-bottom: 1px solid var(--ow-code-line);
  font: 12px var(--ow-font-mono);
  color: var(--ow-code-muted);
}

pre {
  margin: 0;
  padding: 20px;
  display: flex;
  overflow-x: auto;
  background: transparent;
  color: var(--ow-code-text);
  font: 14px/1.7 var(--ow-font-mono);
  counter-reset: lines;
}

pre :slotted(code) {
  width: 100%;
  display: flex;
  flex-direction: column;
  font: inherit;
}

pre :slotted(.line) {
  display: inline-table;
  min-height: 1rem;
}

pre :slotted(.line)::before {
  counter-increment: lines;
  content: counter(lines);
  width: 1.5rem;
  margin-right: 1.25rem;
  display: inline-block;
  text-align: right;
  color: var(--ow-code-number);
}

pre :slotted(.highlight) {
  background: var(--ow-code-highlight);
  display: block;
  margin: 0 -20px;
  padding: 0 20px 0 17px;
  border-left: 3px solid var(--ow-code-highlight-edge);
}
</style>
