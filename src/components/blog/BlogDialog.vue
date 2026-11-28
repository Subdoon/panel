<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import BaseIcon from '../base/BaseIcon.vue'
import { showAnimatedDialog, closeAnimatedDialog } from '../../services/dialogMotion.js'
const props = defineProps({ title: { type: String, required: true }, pending: Boolean, wide: Boolean, closeGuard: { type: Function, default: null } })
defineEmits(['close'])
const dialog = ref(null)
let opener
function close(force = false) { if (!props.pending && (force === true || !props.closeGuard || props.closeGuard())) closeAnimatedDialog(dialog.value) }
onMounted(() => {
  opener = document.activeElement
  showAnimatedDialog(dialog.value)
})
onBeforeUnmount(() => {
  dialog.value?.close()
  if (opener?.isConnected) opener.focus({ preventScroll: true })
})
defineExpose({ close })
</script>
<template>
  <dialog
    ref="dialog"
    class="blog-dialog dialog-frame"
    :class="{ 'blog-dialog--wide': wide }"
    :aria-label="title"
    :data-sheet-locked="pending ? 'true' : undefined"
    @cancel.prevent="close"
    @sheet-dismiss="(pending || (closeGuard && !closeGuard())) && $event.preventDefault()"
    @close="$emit('close')"
  >
    <div class="dialog-frame-layout">
      <header class="dialog-frame-header">
        <BaseIcon name="document-text" /><h2>{{ title }}</h2><button
          type="button"
          class="dialog-frame-close"
          aria-label="بستن پنجره"
          :disabled="pending"
          @click="close"
        >
          بستن
        </button>
      </header>
      <div class="dialog-frame-body dialog-frame-body--spaced">
        <slot :close="close" />
      </div>
    </div>
  </dialog>
</template>
