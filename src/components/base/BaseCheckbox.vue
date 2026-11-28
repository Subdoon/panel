<script setup>
import { computed, useAttrs, useId } from 'vue'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  modelValue: { type: [Boolean, Array], default: false },
  value: { type: [String, Number, Boolean], default: true },
  id: { type: String, default: '' },
  disabled: Boolean,
  indeterminate: Boolean,
})
const emit = defineEmits(['update:modelValue', 'change'])
const uid = useId()
const attrs = useAttrs()
function inputAttrs() { return Object.fromEntries(Object.entries(attrs).filter(([key]) => key !== 'class' && key !== 'style')) }
const checked = computed(() => Array.isArray(props.modelValue) ? props.modelValue.includes(props.value) : props.modelValue)
function change(event) {
  if (props.disabled) return
  const next = Array.isArray(props.modelValue)
    ? event.target.checked ? [...props.modelValue.filter(item => item !== props.value), props.value] : props.modelValue.filter(item => item !== props.value)
    : event.target.checked
  emit('update:modelValue', next)
  emit('change', next)
}
</script>

<template>
  <label
    class="base-checkbox"
    :class="[$attrs.class, { 'is-disabled': disabled }]"
    :style="$attrs.style"
    :for="id || uid"
  >
    <input
      v-bind="inputAttrs()"
      :id="id || uid"
      type="checkbox"
      :value="value"
      :checked="checked"
      :indeterminate="indeterminate"
      :disabled="disabled"
      @change="change"
    />
    <span
      class="checkbox-control"
      aria-hidden="true"
    />
    <span class="checkbox-label"><slot /></span>
  </label>
</template>

<style scoped>
.base-checkbox { position: relative; display: inline-flex; align-items: center; gap: 10px; min-height: 40px; max-width: 100%; cursor: pointer; color: var(--text); font-size: 12px; line-height: 1.9; }
input { position: absolute; inset-inline-start: 0; width: 20px; height: 20px; opacity: 0; margin: 0; }
.checkbox-control { position: relative; display: inline-block; flex: none; width: 20px; height: 20px; border: 1px solid var(--control-border); border-radius: 6px; background: var(--surface); transition: background .15s, border-color .15s; }
input:checked + .checkbox-control, input:indeterminate + .checkbox-control { background: var(--primary); border-color: var(--primary); }
input:checked + .checkbox-control::after { content: ''; position: absolute; width: 5px; height: 9px; border: solid #fff; border-width: 0 2px 2px 0; top: 3px; left: 6px; transform: rotate(45deg); }
input:indeterminate + .checkbox-control::after { content: ''; position: absolute; inset: 8px 4px; border: 0; background: #fff; transform: none; width: auto; height: 2px; }
input:focus-visible + .checkbox-control { outline: 2px solid var(--control-focus-border, var(--primary)); outline-offset: 3px; box-shadow: var(--control-focus-shadow); }
.checkbox-label { min-width: 0; }
.is-disabled { opacity: .55; cursor: not-allowed; }
@media(prefers-reduced-motion: reduce) { .checkbox-control { transition: none; } }
</style>
