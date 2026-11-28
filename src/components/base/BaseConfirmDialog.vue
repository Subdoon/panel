<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import BaseIcon from './BaseIcon.vue'
import BaseButton from './BaseButton.vue'
import { closeAnimatedDialog, showAnimatedDialog } from '../../services/dialogMotion.js'
const props = defineProps({ open: Boolean, pending: Boolean, title: { type: String, required: true }, description: { type: String, required: true }, confirmLabel: { type: String, default: 'تأیید' }, cancelLabel: { type: String, default: 'انصراف' }, danger: Boolean, dialogClass: { type: String, default: '' }, icon: { type: String, default: '' } })
const emit = defineEmits(['confirm', 'cancel'])
const dialog = ref(null)
let opener
watch(() => props.open, async open => {
  if (open) {
    opener = document.activeElement
    await nextTick()
    if (props.open) showAnimatedDialog(dialog.value)
  } else await closeAnimatedDialog(dialog.value)
}, { immediate: true })
function cancel() { if (!props.pending) emit('cancel') }
function closed() { (opener?.isConnected ? opener : document.querySelector('#main-content'))?.focus({ preventScroll: true }) }
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="app-dialog profile-dialog dialog-frame admin-confirm"
      :class="dialogClass"
      :aria-label="title"
      @cancel.prevent="cancel"
      @close="closed"
      @click="($event.target === dialog) && cancel()"
      @sheet-dismiss.prevent="cancel"
    >
      <header class="dialog-frame-header">
        <h2>{{ title }}</h2><button
          type="button"
          class="dialog-frame-close"
          :disabled="pending"
          aria-label="بستن"
          @click="cancel"
        >
          <BaseIcon name="close-circle" />
        </button>
      </header>
      <div class="dialog-frame-body">
        <span
          class="admin-confirm-icon"
          :class="{ 'is-danger': danger }"
        ><BaseIcon :name="icon || (danger ? 'trash' : 'info-circle')" /></span>
        <p>{{ description }}</p>
        <slot />
        <div class="admin-confirm-actions">
          <BaseButton
            variant="secondary"
            :disabled="pending"
            autofocus
            @click="cancel"
          >
            {{ cancelLabel }}
          </BaseButton><BaseButton
            :disabled="pending"
            :class="{ 'admin-danger-button': danger }"
            @click="emit('confirm')"
          >
            {{ pending ? 'در حال انجام…' : confirmLabel }}
          </BaseButton>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>
