<script setup>
import { closeAnimatedDialog, showAnimatedDialog } from '../../services/dialogMotion.js'
import { onBeforeUnmount, ref, useId } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'

defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
})

const dialog = ref(null)
const trigger = ref(null)
const closeButton = ref(null)
const open = ref(false)
const titleId = useId()
const descriptionId = useId()

function show() {
  if (dialog.value?.open) return
  showAnimatedDialog(dialog.value)
  open.value = true
  closeButton.value?.focus()
}

function hide() {
  closeAnimatedDialog(dialog.value)
}

function handleClose() {
  open.value = false
  if (trigger.value?.$el?.isConnected) trigger.value.$el.focus()
}

function handleBackdropClick(event) {
  if (event.target !== dialog.value) return
  const bounds = dialog.value.getBoundingClientRect()
  if (event.clientX < bounds.left || event.clientX > bounds.right
    || event.clientY < bounds.top || event.clientY > bounds.bottom) hide()
}

onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <div class="chart-data-action">
    <BaseButton
      ref="trigger"
      variant="secondary"
      :aria-expanded="open"
      aria-haspopup="dialog"
      @click="show"
    >
      <BaseIcon name="eye" />
      نمایش داده‌های عددی
    </BaseButton>
  </div>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="chart-data-dialog dialog-frame"
      :aria-labelledby="titleId"
      :aria-describedby="description ? descriptionId : undefined"
      @click="handleBackdropClick"
      @close="handleClose"
      @cancel.prevent="hide"
    >
      <header class="chart-data-dialog-header dialog-frame-header">
        <div>
          <h2 :id="titleId">
            {{ title }}
          </h2>
        </div>
        <button
          ref="closeButton"
          type="button"
          class="chart-data-dialog-close"
          aria-label="بستن داده‌های نمودار"
          @click="hide"
        >
          <BaseIcon name="close-circle" />
        </button>
      </header>
      <div class="dialog-frame-body dialog-frame-body--flush">
        <div class="dialog-frame-description">
          <p
            v-if="description"
            :id="descriptionId"
          >
            {{ description }}
          </p>
        </div>
        <div class="chart-data-dialog-body">
          <p class="chart-data-dialog-hint">
            برای دیدن همهٔ ستون‌ها، جدول را به طرفین بکشید.
          </p>
          <slot />
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.chart-data-action {
  display: flex;
  justify-content: flex-end;
  padding-inline: 22px;
  margin-block-start: 8px;
}

.chart-data-action .base-button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 36px;
  font-size: 11px;
}

.chart-data-action .iconsax-icon,
.chart-data-dialog-close .iconsax-icon {
  width: 18px;
  height: 18px;
}

.chart-data-dialog {
  width: min(820px, calc(100vw - 32px));
  max-width: none;
  max-height: min(78dvh, 680px);
  margin: auto;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 24px;
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 24px 72px #10234c30;
}

.chart-data-dialog[open] {
  display: flex;
  flex-direction: column;
}


.chart-data-dialog-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
  padding: 20px 24px 17px;
  border-bottom: 1px solid var(--border);
}

.chart-data-dialog-header h2 {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.7;
}

.chart-data-dialog-header p {
  margin-block-start: 3px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.8;
}

.chart-data-dialog-close {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-soft);
  color: var(--muted);
  cursor: pointer;
}

.chart-data-dialog-close:hover {
  color: var(--primary);
  background: var(--primary-light);
}

.chart-data-dialog-body {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 18px 24px 24px;
}

.chart-data-dialog-body :deep(.table-scroll) {
  max-width: 100%;
  max-height: calc(min(78dvh, 680px) - 150px);
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: 14px;
}

.chart-data-dialog-body :deep(th) {
  position: sticky;
  top: 0;
  z-index: 1;
}

.chart-data-dialog-hint { display: none; }

@media (max-width: 640px) {
  .chart-data-action { padding-inline: 16px; }

  .chart-data-dialog {
    position: fixed;
    inset-block-start: auto;
    inset-block-end: 0;
    width: 100%;
    max-height: 85dvh;
    margin: 0;
    border-radius: 24px 24px 0 0;
    border-bottom: 0;
  }

  .chart-data-dialog-header { padding: 17px 18px 14px; }
  .chart-data-dialog-body { padding: 14px 16px calc(18px + env(safe-area-inset-bottom)); }
  .chart-data-dialog-hint { display: block; margin-block-end: 10px; color: var(--muted); font-size: 10px; }
  .chart-data-dialog-body :deep(.table-scroll) { max-height: calc(85dvh - 128px - env(safe-area-inset-bottom)); }
}
</style>
