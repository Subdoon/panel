<script setup>
import { computed, ref, useId } from 'vue'
import BaseIcon from './BaseIcon.vue'
import { slugFromTitle } from '../../utils/slug.js'

const props = defineProps({
  modelValue: { type: String, default: '' },
  title: { type: String, default: '' },
  disabled: Boolean,
  readonly: Boolean,
  invalid: Boolean,
  maxLength: { type: Number, default: 180 },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])
const id = useId()
const input = ref(null)
const generatedSlug = computed(() => slugFromTitle(props.title, props.maxLength))
function generate() {
  if (!props.disabled && !props.readonly && generatedSlug.value) emit('update:modelValue', generatedSlug.value)
}
function focus() {
  input.value?.scrollIntoView({ block: 'center' })
  input.value?.focus({ preventScroll: true })
}
defineExpose({ focus })
</script>

<template>
  <div class="base-slug-field">
    <div class="base-slug-field__heading">
      <label :for="id">نامک</label>
      <button
        v-if="!readonly"
        type="button"
        class="base-slug-field__generate"
        :disabled="disabled || !generatedSlug"
        aria-label="ساخت نامک از عنوان"
        :aria-controls="id"
        @click="generate"
      >
        <BaseIcon name="link-2" />
        <span>از عنوان بساز</span>
      </button>
    </div>
    <input
      :id="id"
      ref="input"
      :value="modelValue"
      type="text"
      dir="auto"
      :maxlength="maxLength"
      autocomplete="off"
      autocapitalize="none"
      :spellcheck="false"
      :disabled="disabled"
      :readonly="readonly"
      :aria-invalid="invalid || !!error"
      :aria-describedby="`${id}-hint${error ? ` ${id}-error` : ''}`"
      placeholder="نامک-از-عنوان"
      @input="emit('update:modelValue', $event.target.value)"
    />
    <small :id="`${id}-hint`">اگر خالی بماند، هنگام ذخیره از عنوان ساخته می‌شود.<template v-if="hint"> {{ hint }}</template></small>
    <small
      v-if="error"
      :id="`${id}-error`"
      class="base-slug-field__error"
      role="alert"
    >{{ error }}</small>
  </div>
</template>

<style scoped>
.base-slug-field { display: grid; align-content: start; gap: 8px; min-width: 0; color: var(--text); }
.base-slug-field__heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 32px; }
.base-slug-field__heading label { font-size: 11px; font-weight: 650; }
.base-slug-field__generate { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; gap: 5px; min-height: 32px; padding: 4px 9px; border: 1px solid color-mix(in srgb, var(--primary) 15%, var(--border)); border-radius: 9px; background: var(--primary-light); color: var(--primary); font: 11px var(--font-sans); cursor: pointer; }
.base-slug-field__generate:hover:not(:disabled) { border-color: var(--primary); }
.base-slug-field__generate:disabled { opacity: .45; cursor: not-allowed; }
.base-slug-field__generate:focus-visible { outline: 2px solid var(--primary); outline-offset: 3px; }
.base-slug-field__generate .iconsax-icon { width: 15px; height: 15px; }
.base-slug-field input { min-width: 0; width: 100%; min-height: 44px; border: 1px solid var(--control-border); border-radius: 12px; background: var(--surface-soft); color: var(--text); padding: 11px 13px; font: 12px var(--font-sans); line-height: 1.9; }
.base-slug-field input[aria-invalid=true] { border-color: var(--danger); }
.base-slug-field small { color: var(--text-secondary); font-size: 10px; line-height: 1.9; }
.base-slug-field .base-slug-field__error { color: var(--danger); }
</style>
