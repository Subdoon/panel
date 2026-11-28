<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseConfirmDialog from '../base/BaseConfirmDialog.vue'
import { useDraftGuard } from '../../composables/useDraftGuard.js'
import { showAnimatedDialog, closeAnimatedDialog } from '../../services/dialogMotion.js'
const props = defineProps({ open: Boolean, pending: Boolean, dirty: Boolean, title: { type: String, required: true } })
const emit = defineEmits(['close'])
const dialog = ref(null), discardOpen = ref(false)
const { leaveOpen, resolveLeave } = useDraftGuard(computed(() => props.open && props.dirty), computed(() => props.open && props.pending))
let opener
watch(() => props.open, async open => {
  if (open) { discardOpen.value = false; opener = document.activeElement; await nextTick(); if (props.open) showAnimatedDialog(dialog.value) }
  else await closeAnimatedDialog(dialog.value)
}, { immediate: true })
function close() { if (props.pending) return; if (props.dirty) discardOpen.value = true; else emit('close') }
function discard() { discardOpen.value = false; emit('close') }
function closed() { (opener?.isConnected ? opener : document.querySelector('.admins-library .base-refresh-button') || document.querySelector('#main-content'))?.focus({ preventScroll: true }) }
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="app-dialog profile-dialog dialog-frame admins-dialog"
      :aria-label="title"
      @cancel.prevent="close"
      @sheet-dismiss.prevent="close"
      @close="closed"
      @click="($event.target === dialog) && close()"
    >
      <div class="dialog-frame-layout">
        <header class="dialog-frame-header">
          <h2>{{ title }}</h2><button
            type="button"
            class="dialog-frame-close"
            :disabled="pending"
            aria-label="بستن"
            @click="close"
          >
            <BaseIcon name="close-circle" />
          </button>
        </header>
        <div class="dialog-frame-body">
          <slot :close="close" />
        </div>
      </div>
    </dialog>
  </Teleport>
  <BaseConfirmDialog
    :open="discardOpen || leaveOpen"
    title="تغییرات ذخیره نشده‌اند"
    description="با خروج، تغییرات واردشده کنار گذاشته می‌شوند."
    confirm-label="خروج بدون ذخیره"
    cancel-label="ادامه ویرایش"
    @confirm="leaveOpen ? resolveLeave(true) : discard()"
    @cancel="discardOpen = false; resolveLeave(false)"
  />
</template>
