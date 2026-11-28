<script setup>
import BaseIcon from './BaseIcon.vue'

defineProps({ loading: Boolean, disabled: Boolean, label: { type: String, default: 'به‌روزرسانی فهرست' } })
defineEmits(['click'])
</script>

<template>
  <button
    v-tooltip="loading ? 'در حال به‌روزرسانی…' : label"
    type="button"
    class="base-refresh-button"
    :disabled="disabled || loading"
    :aria-label="loading ? 'در حال به‌روزرسانی…' : label"
    :aria-busy="loading"
    @click="$emit('click', $event)"
  >
    <BaseIcon name="refresh-arrow-01" />
  </button>
</template>

<style scoped>
.base-refresh-button { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 36px; width: 36px; height: 36px; padding: 0; border: 1px solid var(--control-border); border-radius: 10px; background: transparent; color: var(--muted); cursor: pointer; }
.base-refresh-button :deep(.iconsax-icon) { width: 16px; height: 16px; }
.base-refresh-button:hover:not(:disabled) { background: var(--surface-soft); color: var(--primary); }
.base-refresh-button:focus-visible { outline: 2px solid var(--control-focus-border); outline-offset: 3px; }
.base-refresh-button:disabled { opacity: .5; cursor: default; }
.base-refresh-button[aria-busy="true"] :deep(.iconsax-icon) { animation: refresh-rotate 1s linear infinite; }
@keyframes refresh-rotate { to { transform: rotate(360deg); } }
@media (pointer: coarse) { .base-refresh-button { flex-basis: 44px; width: 44px; height: 44px; } }
@media (prefers-reduced-motion: reduce) { .base-refresh-button[aria-busy="true"] :deep(.iconsax-icon) { animation: none; } }
</style>
