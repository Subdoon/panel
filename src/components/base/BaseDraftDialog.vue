<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import BaseIcon from './BaseIcon.vue'
import BaseConfirmDialog from './BaseConfirmDialog.vue'
import { useDraftGuard } from '../../composables/useDraftGuard.js'
import { closeAnimatedDialog, showAnimatedDialog } from '../../services/dialogMotion.js'
const props = defineProps({ open: Boolean, pending: Boolean, dirty: Boolean, title: { type: String, required: true }, wide: Boolean, dialogClass: { type: String, default: '' } })
const emit = defineEmits(['close'])
const dialog = ref(null), discardOpen = ref(false), id = useId()
const { leaveOpen, resolveLeave } = useDraftGuard(computed(() => props.open && props.dirty), computed(() => props.open && props.pending))
let opener
watch(() => props.open, async open => {
  discardOpen.value = false
  if (open) { opener = document.activeElement; await nextTick(); if (props.open) showAnimatedDialog(dialog.value) }
  else await closeAnimatedDialog(dialog.value)
}, { immediate: true })
function close() { if (props.pending) return; if (props.dirty) discardOpen.value = true; else emit('close') }
function discard() { discardOpen.value = false; emit('close') }
function restoreFocus() { (opener?.isConnected ? opener : document.querySelector('#main-content'))?.focus({ preventScroll: true }) }
onBeforeUnmount(() => dialog.value?.close())
</script>
<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="app-dialog profile-dialog dialog-frame draft-dialog"
      :class="[{ 'draft-dialog--wide': wide }, dialogClass]"
      :aria-labelledby="`${id}-title`"
      @cancel.prevent="close"
      @sheet-dismiss.prevent="close"
      @close="restoreFocus"
      @click="($event.target === dialog) && close()"
    >
      <div class="dialog-frame-layout">
        <header class="dialog-frame-header">
          <slot name="icon" />
          <h2 :id="`${id}-title`">
            {{ title }}
          </h2>
          <button
            type="button"
            class="dialog-frame-close"
            :disabled="pending"
            aria-label="بستن"
            @click="close"
          >
            <BaseIcon name="close-circle" />
          </button>
        </header>
        <div
          class="dialog-frame-body dialog-frame-body--spaced"
          :aria-busy="pending"
        >
          <slot />
        </div>
        <footer
          v-if="$slots.footer"
          class="draft-dialog-footer"
        >
          <slot
            name="footer"
            :close="close"
          />
        </footer>
      </div>
    </dialog>
  </Teleport>
  <BaseConfirmDialog
    :open="discardOpen || leaveOpen"
    title="تغییرات ذخیره نشده‌اند"
    description="با خروج، تغییرات ذخیره‌نشده کنار گذاشته می‌شوند."
    confirm-label="خروج بدون ذخیره"
    cancel-label="ادامه ویرایش"
    @cancel="leaveOpen ? resolveLeave(false) : discardOpen = false"
    @confirm="leaveOpen ? resolveLeave(true) : discard()"
  />
</template>
<style scoped>
.draft-dialog { width: min(620px, calc(100vw - 32px)); }
.draft-dialog--wide { width: min(880px, calc(100vw - 32px)); }
.draft-dialog-footer { display: flex; flex: none; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px 22px; border-top: 1px solid var(--border); background: var(--surface); }
@media(max-width:640px) { .draft-dialog, .draft-dialog--wide { width: 100%; } .draft-dialog-footer { padding: 14px 16px; } }
</style>
