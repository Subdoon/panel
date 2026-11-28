<script setup>
import { postStatusLabel } from '../../utils/posts.js'
defineProps({ status: { type: String, required: true } })
</script>
<template>
  <span
    class="post-status"
    :class="`post-status--${status}`"
  ><i aria-hidden="true" />{{ postStatusLabel(status) }}</span>
</template>
<style scoped>
.post-status { --status-color: var(--muted); display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px; border: 1px solid color-mix(in srgb, var(--status-color) 17%, transparent); border-radius: 7px; background: color-mix(in srgb, var(--status-color) 8%, var(--surface)); color: var(--status-color); font-size: 10px; font-weight: 650; white-space: nowrap; }
.post-status--published { --status-color: var(--success); }
.post-status--coming_soon { --status-color: var(--amber); }
i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
:root[data-theme='dark'] .post-status--published { --status-color: #62c7a7; }
</style>
