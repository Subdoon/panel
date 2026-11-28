<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { RouterLink } from 'vue-router'
import BaseButton from './BaseButton.vue'
import BaseIcon from './BaseIcon.vue'

const props = defineProps({ label: { type: String, required: true }, to: { type: [String, Object], default: null }, disabled: Boolean, actions: { type: Array, default: () => [] } })
const emit = defineEmits(['click', 'action'])
const root = ref(null), expanded = ref(false), id = useId()
function close(restoreFocus = false) { expanded.value = false; if (restoreFocus) root.value?.querySelector('.management-create-fab')?.focus() }
async function toggle(event) {
  if (!props.actions.length) { emit('click', event); return }
  expanded.value = !expanded.value
  if (expanded.value) { await nextTick(); root.value?.querySelector('.create-fab-action')?.focus() }
}
function select(action) { close(true); emit('action', action.key) }
function outside(event) { if (!root.value?.contains(event.target)) close() }
function escape(event) { if (expanded.value && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true) } }
function moveFocus(event) {
  if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const buttons = [...root.value.querySelectorAll('.create-fab-action')], index = buttons.indexOf(document.activeElement)
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
  buttons[next]?.focus()
}
watch(() => [props.disabled, props.actions], () => close())
onMounted(() => { document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape) })
onBeforeUnmount(() => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) })
</script>

<template>
  <div
    ref="root"
    class="management-create-fab-container"
    @focusout="($event.relatedTarget && !root.contains($event.relatedTarget)) && close()"
  >
    <Transition name="create-fab">
      <div
        v-if="expanded && actions.length"
        :id="id"
        class="create-fab-actions"
        role="group"
        :aria-label="label"
        @keydown="moveFocus"
      >
        <button
          v-for="action in actions"
          :key="action.key"
          type="button"
          class="create-fab-action"
          @click="select(action)"
        >
          <span>{{ action.label }}</span><span class="create-fab-action-icon"><BaseIcon :name="action.icon || 'add'" /></span>
        </button>
      </div>
    </Transition>
    <RouterLink
      v-if="to"
      v-slot="{ href, navigate }"
      :to="to"
      custom
    >
      <a
        v-tooltip="label"
        :href="disabled ? undefined : href"
        role="link"
        class="base-button base-button--primary management-create-fab"
        :aria-label="label"
        :aria-disabled="disabled || undefined"
        :tabindex="disabled ? -1 : undefined"
        @click="disabled ? $event.preventDefault() : navigate($event)"
      >
        <BaseIcon name="add" /><span class="management-create-fab-label">{{ label }}</span>
      </a>
    </RouterLink>
    <BaseButton
      v-else
      v-tooltip="label"
      class="management-create-fab"
      :disabled="disabled"
      :aria-label="label"
      :aria-expanded="actions.length ? expanded : undefined"
      :aria-controls="actions.length && expanded ? id : undefined"
      @click="toggle"
    >
      <BaseIcon :name="expanded ? 'close-circle' : 'add'" /><span class="management-create-fab-label">{{ label }}</span>
    </BaseButton>
  </div>
</template>

<style scoped>
.create-fab-actions { position: fixed; z-index: 31; inset-inline-end: 26px; inset-block-end: max(94px, calc(env(safe-area-inset-bottom) + 94px)); display: grid; justify-items: end; gap: 12px; pointer-events: auto; }
.create-fab-action { display: flex; align-items: center; gap: 10px; border: 0; padding: 0; background: transparent; color: var(--text); font: 12px var(--font-sans); }
.create-fab-action > span:first-child { padding: 8px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); box-shadow: 0 4px 18px #0001; }
.create-fab-action-icon { display: grid; place-items: center; width: 46px; height: 46px; border: 1px solid var(--border); border-radius: 15px; background: var(--surface); color: var(--primary); box-shadow: 0 6px 22px #0002; }
.create-fab-action:hover .create-fab-action-icon { background: var(--primary-light); border-color: var(--primary); }
.create-fab-action:focus-visible { outline: 2px solid var(--primary); outline-offset: 5px; border-radius: 12px; }
.create-fab-enter-active, .create-fab-leave-active { transition: opacity .18s, transform .18s; }
.create-fab-enter-from, .create-fab-leave-to { opacity: 0; transform: translateY(12px); }
@media (max-width: 760px) { .create-fab-actions { inset-inline-end: 19px; inset-block-end: max(86px, calc(env(safe-area-inset-bottom) + 86px)); } }
@media (prefers-reduced-motion: reduce) { .create-fab-enter-active, .create-fab-leave-active { transition: none; } }
</style>
