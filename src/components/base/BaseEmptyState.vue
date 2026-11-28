<script setup>
import BaseIcon from './BaseIcon.vue'
defineProps({
  title: { type: String, required: true },
  description: { type: String, required: true },
  icon: { type: String, default: 'document-text-bulk' },
  filtered: Boolean,
  compact: Boolean,
  headingTag: { type: String, default: 'h2', validator: value => ['h2', 'h3', 'h4'].includes(value) },
})
</script>
<template>
  <div
    class="empty-state"
    :class="{ 'is-compact': compact, 'is-filtered': filtered }"
    role="status"
    aria-live="polite"
  >
    <div
      class="empty-art"
      aria-hidden="true"
    >
      <span class="empty-orbit" />
      <span class="empty-sheet empty-sheet--back" />
      <span class="empty-sheet"><BaseIcon :name="icon" /><i /><i /></span>
      <span class="empty-mark"><BaseIcon :name="filtered ? 'search-normal' : 'minus'" /></span>
    </div>
    <component
      :is="headingTag"
      class="empty-title"
    >
      {{ title }}
    </component>
    <p class="empty-description">
      {{ description }}
    </p>
    <div
      v-if="$slots.default"
      class="empty-actions"
    >
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 0; min-height: 292px; padding: 36px 24px; text-align: center; }
.empty-art { position: relative; flex-shrink: 0; width: 116px; height: 100px; margin-bottom: 22px; color: var(--primary); }
.empty-orbit { position: absolute; inset: 2px 9px; border: 1px dashed color-mix(in srgb, var(--primary) 20%, var(--border)); border-radius: 50%; background: radial-gradient(circle, var(--primary-light), transparent 72%); }
.empty-sheet { position: absolute; inset-block-start: 13px; inset-inline-start: 28px; display: flex; flex-direction: column; align-items: center; gap: 6px; width: 62px; height: 76px; padding: 12px; border: 1px solid var(--control-border); border-radius: 16px; background: var(--surface); box-shadow: 0 6px 18px color-mix(in srgb, var(--primary) 7%, transparent); }
.empty-sheet--back { transform: rotate(-14deg) translate(7px, -3px); background: var(--primary-light); box-shadow: none; }
.empty-sheet > .iconsax-icon { width: 27px; height: 27px; margin-bottom: 3px; }
.empty-sheet i { width: 30px; height: 3px; flex-shrink: 0; border-radius: 3px; background: var(--border); }
.empty-sheet i:last-child { width: 20px; }
.empty-mark { position: absolute; inset-inline-end: 8px; inset-block-end: 3px; display: grid; place-items: center; width: 30px; height: 30px; background: var(--primary-light); border: 3px solid var(--surface); border-radius: 11px; }
.empty-mark .iconsax-icon { width: 16px; height: 16px; }
.empty-state .empty-title { max-width: 100%; margin: 0; color: var(--text); font-size: 17px; line-height: 1.9; font-weight: 750; overflow-wrap: anywhere; }
.empty-state .empty-description { max-width: 420px; margin: 8px 0 0; color: var(--text-secondary); font-size: 12px; line-height: 2.1; overflow-wrap: anywhere; }
.empty-actions { display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
.empty-actions:empty { display: none; }
.empty-actions :deep(.base-button) { min-height: 42px; font-size: 12px; }
.empty-state.is-compact { min-height: 180px; padding: 24px 16px; }
.is-compact .empty-art { width: 64px; height: 58px; margin-bottom: 12px; }
.is-compact .empty-orbit, .is-compact .empty-sheet--back, .is-compact .empty-sheet i { display: none; }
.is-compact .empty-sheet { inset-block-start: 0; inset-inline-start: 6px; width: 50px; height: 50px; padding: 12px; border-radius: 15px; background: var(--primary-light); box-shadow: none; }
.is-compact .empty-sheet > .iconsax-icon { flex-shrink: 0; width: 24px; height: 24px; margin: 0; }
.is-compact .empty-mark { width: 24px; height: 24px; inset-inline-end: 0; inset-block-end: 0; border-width: 2px; border-radius: 9px; }
.is-compact .empty-title { font-size: 14px; }
.is-compact .empty-description { font-size: 11px; }
.is-compact .empty-actions { margin-top: 16px; }
@media (max-width: 640px) { .empty-state { min-height: 260px; padding: 28px 18px; } .empty-state .empty-title { font-size: 16px; } .empty-state.is-compact .empty-title { font-size: 14px; } }
</style>
