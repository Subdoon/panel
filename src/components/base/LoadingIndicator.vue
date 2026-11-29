<script setup>
import { useLoadingIndicator } from '../../composables/useLoadingIndicator.js'

const props = defineProps({ active: Boolean })
const { visible, progress, resetting } = useLoadingIndicator(() => props.active)
</script>

<template>
  <span
    class="sr-only"
    role="status"
  >{{ active && visible ? 'در حال بارگذاری…' : '' }}</span>
  <div
    class="loading-indicator"
    :class="{ 'is-visible': visible, 'is-resetting': resetting }"
    aria-hidden="true"
  >
    <span
      class="loading-indicator__bar"
      :style="{ '--loading-width': `${progress}%` }"
    />
  </div>
</template>

<style scoped>
.loading-indicator {
  position: fixed;
  z-index: 1500;
  inset-block-start: 0;
  inset-inline: 0;
  block-size: 4px;
  pointer-events: none;
  opacity: 0;
  background: color-mix(in srgb, var(--primary) 12%, transparent);
  transition: opacity 180ms ease;
}

.loading-indicator.is-visible { opacity: 1; }

.loading-indicator__bar {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  inline-size: var(--loading-width);
  border-radius: 999px;
  background: linear-gradient(270deg, var(--primary), var(--primary-bright) 55%, var(--cyan));
  box-shadow: 0 1px 9px color-mix(in srgb, var(--primary-bright) 45%, transparent);
  transition: inline-size 240ms cubic-bezier(.22, 1, .36, 1);
}

.loading-indicator__bar::after {
  content: '';
  position: absolute;
  inset-block: 0;
  inset-inline-end: 0;
  inline-size: min(56px, 38%);
  border-radius: inherit;
  background: linear-gradient(270deg, transparent, color-mix(in srgb, var(--cyan) 65%, white));
  box-shadow: 0 0 8px color-mix(in srgb, var(--cyan) 48%, transparent);
}

.loading-indicator.is-resetting .loading-indicator__bar { transition: none; }

@media (prefers-reduced-motion: reduce) {
  .loading-indicator, .loading-indicator__bar { transition: none; }
  .loading-indicator__bar { inline-size: 32%; }
}

@media (forced-colors: active) {
  .loading-indicator__bar { forced-color-adjust: none; background: Highlight; box-shadow: none; }
  .loading-indicator__bar::after { display: none; }
}
</style>
