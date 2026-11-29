<script setup>
defineProps({
  node: { type: Object, required: true },
  depth: { type: Number, default: 0 },
})
</script>

<template>
  <li :style="{ '--opacity': 0.15 + depth * 0.2 }">
    {{ node.value }}
    <ul v-if="node.left || node.right">
      <TreeNode v-if="node.left" :node="node.left" :depth="depth + 1" />
      <TreeNode v-if="node.right" :node="node.right" :depth="depth + 1" />
    </ul>
  </li>
</template>

<style scoped>
li {
  background: rgba(255, 0, 0, var(--opacity, 0.15));
}
</style>
