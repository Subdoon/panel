<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import BaseIcon from './BaseIcon.vue'
import { useToastManager } from '../../services/toast.js'

const typeMeta = {
  info: { label: 'اطلاعات', icon: 'info-circle' },
  success: { label: 'موفق', icon: 'tick-circle' },
  failed: { label: 'ناموفق', icon: 'close-circle' },
  alert: { label: 'هشدار', icon: 'info-circle' },
}

const { toasts, dismissToast, pauseToast, resumeToast, runToastAction } = useToastManager()
const host = ref(null)
const target = shallowRef('body')
let observer

function syncTarget() {
  // A body-level toast is inert underneath showModal(). Keep the live region in
  // the active dialog, then use the popover top layer to escape its clipping.
  const dialogs = [...document.querySelectorAll('dialog[open]')].filter(dialog => dialog.matches(':modal'))
  target.value = dialogs.at(-1) || 'body'
}

async function syncLayer() {
  await nextTick()
  if (!host.value?.isConnected || !host.value.showPopover) return
  if (toasts.value.length && !host.value.matches(':popover-open')) host.value.showPopover()
  else if (!toasts.value.length && host.value.matches(':popover-open')) host.value.hidePopover()
}

watch([() => toasts.value.length, target], syncLayer, { flush: 'post' })
onMounted(() => {
  syncTarget()
  syncLayer()
  observer = new MutationObserver(syncTarget)
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] })
})
onBeforeUnmount(() => observer?.disconnect())

function handleFocusOut(event, toastId) {
  if (!event.currentTarget.contains(event.relatedTarget)) {
    resumeToast(toastId)
  }
}

function progressStyle(item) {
  return {
    '--toast-duration': `${item.remaining}ms`,
    '--toast-progress-start': item.duration ? item.remaining / item.duration : 0,
  }
}
</script>

<template>
  <Teleport :to="target">
    <div
      ref="host"
      class="toast-layer"
      popover="manual"
    >
      <TransitionGroup
        name="toast-list"
        tag="section"
        class="toast-viewport"
        aria-label="اعلان‌ها"
      >
        <article
          v-for="item in toasts"
          :key="item.id"
          class="app-toast"
          :class="[`app-toast--${item.type}`, { 'is-paused': item.paused }]"
          :role="item.type === 'failed' || item.type === 'alert' ? 'alert' : 'status'"
          :aria-labelledby="`${item.id}-title`"
          :aria-describedby="`${item.id}-message`"
          @mouseenter="pauseToast(item.id)"
          @mouseleave="resumeToast(item.id)"
          @focusin="pauseToast(item.id)"
          @focusout="handleFocusOut($event, item.id)"
        >
          <div class="app-toast__body">
            <span
              class="app-toast__icon"
              aria-hidden="true"
            >
              <BaseIcon
                :name="typeMeta[item.type].icon"
                :size="22"
              />
            </span>

            <div class="app-toast__content">
              <strong
                :id="`${item.id}-title`"
                class="app-toast__title"
              >
                {{ item.title || typeMeta[item.type].label }}
              </strong>
              <p
                :id="`${item.id}-message`"
                class="app-toast__message"
              >
                {{ item.message }}
              </p>

              <button
                v-if="item.action"
                type="button"
                class="app-toast__action"
                :disabled="item.actionPending"
                @click="runToastAction(item.id)"
              >
                {{ item.actionPending ? 'در حال انجام…' : item.action.label }}
              </button>
            </div>

            <button
              type="button"
              class="app-toast__close"
              :aria-label="`بستن اعلان ${item.title || typeMeta[item.type].label}`"
              @click="dismissToast(item.id)"
            >
              <BaseIcon
                name="close-circle"
                :size="19"
              />
            </button>
          </div>

          <span
            v-if="item.duration"
            class="app-toast__progress"
            aria-hidden="true"
          >
            <span
              :key="item.animationKey"
              class="app-toast__progress-bar"
              :style="progressStyle(item)"
            />
          </span>
        </article>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-layer { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: visible; background: transparent; color: inherit; pointer-events: none; }
</style>
