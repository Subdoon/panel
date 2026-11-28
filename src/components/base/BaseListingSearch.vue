<script setup>
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import BaseIcon from './BaseIcon.vue'

const props = defineProps({ modelValue: { type: String, default: '' }, label: { type: String, required: true }, hideLabel: Boolean, placeholder: { type: String, default: '' }, disabled: Boolean, maxlength: { type: Number, default: undefined }, inputmode: { type: String, default: undefined }, inputDir: { type: String, default: undefined }, normalize: { type: Function, default: value => value } })
const emit = defineEmits(['search'])
const draft = ref(props.modelValue)
const error = ref('')
const input = ref(null)
const id = useId()
let timer
let composing = false
function cancel() { clearTimeout(timer) }
function submit() {
  cancel()
  if (props.disabled || composing) return
  try {
    const value = props.normalize(draft.value.trim())
    error.value = ''
    if (value !== props.modelValue.trim()) emit('search', value)
  } catch (cause) { error.value = cause.message }
}
function schedule() {
  cancel()
  if (!props.disabled && !composing) timer = setTimeout(submit, 400)
}
function update(event) {
  draft.value = event.target.value
  schedule()
}
function startComposition() { composing = true; cancel() }
function endComposition(event) { composing = false; update(event) }
function clear() {
  draft.value = ''
  submit()
  input.value?.focus()
}
watch(() => props.modelValue, value => { cancel(); draft.value = value; error.value = '' })
watch(() => props.disabled, disabled => { if (disabled) cancel(); else schedule() })
onBeforeUnmount(cancel)
</script>

<template>
  <form
    class="listing-search"
    role="search"
    :aria-label="label"
    @submit.prevent="submit"
  >
    <div class="listing-search-field">
      <label
        :for="id"
        :class="{ 'sr-only': hideLabel }"
      >{{ label }}</label>
      <div class="listing-search-control">
        <BaseIcon name="search-normal" />
        <input
          :id="id"
          ref="input"
          :value="draft"
          type="search"
          :maxlength="maxlength"
          :inputmode="inputmode"
          :dir="inputDir"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="error ? `${id}-error` : undefined"
          :placeholder="placeholder || `${label}…`"
          :disabled="disabled"
          @input="update"
          @compositionstart="startComposition"
          @compositionend="endComposition"
        />
        <button
          v-if="draft || modelValue"
          type="button"
          class="listing-search-clear"
          aria-label="پاک کردن جست‌وجو"
          :disabled="disabled"
          @click="clear"
        >
          <BaseIcon name="close-circle" />
        </button>
      </div>
      <p
        v-if="error"
        :id="`${id}-error`"
        class="listing-validation"
        role="alert"
      >
        {{ error }}
      </p>
    </div>
  </form>
</template>

<style scoped>
.listing-search { display: flex; flex: 1 1 280px; align-items: flex-end; min-width: 0; }
.listing-search-field { display: grid; flex: 1; min-width: 0; gap: 7px; }
.listing-search-field label { color: var(--text-secondary); font-size: 11px; font-weight: 600; }
.listing-search-control { display: flex; align-items: center; gap: 8px; min-height: 44px; padding-inline: 12px; border: 1px solid var(--control-border); border-radius: 12px; background: var(--surface-soft); }
.listing-search-control:focus-within { border-color: var(--control-focus-border); box-shadow: var(--control-focus-shadow); }
.listing-search-control > .iconsax-icon { flex-shrink: 0; width: 18px; height: 18px; color: var(--muted); }
.listing-search-control input { flex: 1; width: 100%; min-width: 0; border: 0; outline: 0; padding-block: 10px; background: transparent; color: var(--text); font: 12px var(--font-sans); }
.listing-search-control input:focus-visible { outline: 0; box-shadow: none; }
.listing-search-control input::-webkit-search-cancel-button { appearance: none; }
.listing-search-clear { display: grid; place-items: center; flex-shrink: 0; width: 32px; height: 32px; border: 0; border-radius: 8px; background: transparent; color: var(--muted); cursor: pointer; }
.listing-search-clear:focus-visible { outline: 2px solid var(--control-focus-border); outline-offset: 2px; }
.listing-search-clear:disabled { cursor: default; opacity: .5; }
@media (max-width: 640px) { .listing-search { flex-basis: 100%; } }
</style>
