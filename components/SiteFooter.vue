<template>
  <footer>
    <span>Ellensburg, WA</span>
    <nav aria-label="Elsewhere">
      <a href="https://github.com/utroda">GitHub</a>
      <a href="https://www.linkedin.com/in/jared-west-b95264a4/">LinkedIn</a>
      <a href="https://dribbble.com/utroda">Dribbble</a>
    </nav>
  </footer>
</template>

<style scoped>
footer {
  margin-top: 96px; padding: 32px 0 56px; border-top: 1px solid var(--ow-line);
  display: flex; gap: 24px; justify-content: space-between; align-items: baseline; font-size: 14px; color: var(--ow-muted);
}
nav { display: flex; flex-wrap: wrap; gap: 0 20px; }
@media (max-width: 560px) {
  footer { flex-direction: column; align-items: flex-start; gap: 4px; }
}
a { padding: 10px 0; color: var(--ow-muted); text-decoration: none; }
a:hover { color: var(--ow-accent); }
</style>
