<script setup>
// Loading placeholder. `label` is announced to screen readers only.
defineProps({
  variant: { type: String, default: 'table', validator: (v) => ['dashboard', 'table'].includes(v) },
  label: { type: String, default: '' }
})
</script>

<template>
  <div class="skeleton" role="status" aria-live="polite" aria-busy="true">
    <span class="sr-only">{{ label }}</span>

    <div v-if="variant === 'dashboard'" class="skeleton-stack" aria-hidden="true">
      <div class="skeleton-kpis">
        <div v-for="n in 4" :key="n" class="skeleton-block skeleton-kpi"></div>
      </div>
      <div class="skeleton-block skeleton-chart"></div>
      <div class="skeleton-block skeleton-table"></div>
    </div>

    <div v-else class="skeleton-stack skeleton-rows" aria-hidden="true">
      <div class="skeleton-block skeleton-header"></div>
      <div v-for="n in 8" :key="n" class="skeleton-block skeleton-row"></div>
    </div>
  </div>
</template>

<style scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.skeleton-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.skeleton-rows {
  gap: var(--space-3);
}

.skeleton-kpis {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
}

.skeleton-kpi {
  flex: 1 1 200px;
  height: 88px;
}

.skeleton-chart { height: 280px; }
.skeleton-table { height: 200px; }
.skeleton-header { height: 40px; }
.skeleton-row { height: 32px; }

.skeleton-block {
  border-radius: var(--radius-lg);
  background-color: var(--color-border);
  background-image: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.6) 50%,
    transparent 100%
  );
  background-size: 200% 100%;
  background-repeat: no-repeat;
  animation: skeleton-shimmer 1.4s ease-in-out infinite;
}

@keyframes skeleton-shimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-block {
    animation: none;
    background-image: none;
  }
}
</style>
