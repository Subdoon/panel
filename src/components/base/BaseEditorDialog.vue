<script setup>
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import BaseIcon from './BaseIcon.vue'
import { closeAnimatedDialog, showAnimatedDialog } from '../../services/dialogMotion.js'
defineOptions({ inheritAttrs: false })
const props = defineProps({ open: Boolean, pending: Boolean, title: { type: String, required: true } })
const emit = defineEmits(['close'])
const dialog = ref(null), id = useId()
let opener
watch(() => props.open, async value => {
  if (value) {
    opener = document.activeElement
    await nextTick()
    if (props.open) showAnimatedDialog(dialog.value)
  } else await closeAnimatedDialog(dialog.value)
}, { immediate: true })
function close() { if (!props.pending) emit('close') }
function restoreFocus() { (opener?.isConnected ? opener : document.querySelector('#main-content'))?.focus({ preventScroll: true }) }
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog
      v-bind="$attrs"
      ref="dialog"
      class="app-dialog profile-dialog dialog-frame editor-tool-dialog"
      :aria-labelledby="`${id}-title`"
      @cancel.prevent="close"
      @close="restoreFocus"
      @click="($event.target === dialog) && close()"
      @sheet-dismiss.prevent="close"
    >
      <div class="dialog-frame-layout">
        <header class="dialog-frame-header">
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
      </div>
    </dialog>
  </Teleport>
</template>
