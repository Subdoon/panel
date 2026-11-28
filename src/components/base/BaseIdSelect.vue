<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue'
import BaseSelect from './BaseSelect.vue'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, default: () => [] },
  id: { type: String, default: '' },
  ariaLabel: { type: String, required: true },
  disabled: Boolean,
  required: Boolean,
  searchable: Boolean,
  remote: Boolean,
  loading: Boolean,
  error: { type: String, default: '' },
  hasMore: Boolean,
  searchLabel: { type: String, default: 'جست‌وجوی گزینه‌ها' },
  searchPlaceholder: { type: String, default: 'جست‌وجو…' },
  searchQuery: { type: String, default: undefined },
  placeholder: { type: String, default: 'انتخاب کنید' },
  emptyText: { type: String, default: 'گزینه‌ای پیدا نشد.' },
})
const emit = defineEmits(['update:modelValue', 'update:searchQuery', 'search', 'search-submit', 'open', 'load-more', 'retry'])
const generatedId = useId()
const manual = ref(false)
const rememberedOption = ref(null)
let editingManual = false
const manualOption = '__manual__'
const knownOption = computed(() => props.options.find(option => String(option.value) === String(props.modelValue)) || (String(rememberedOption.value?.value) === String(props.modelValue) ? rememberedOption.value : null))
const showManual = computed(() => manual.value || (!props.searchable && !props.options.length) || (props.modelValue !== '' && !knownOption.value))
const selection = computed(() => showManual.value ? manualOption : knownOption.value?.value ?? '')
const choices = computed(() => [...props.options, { value: manualOption, label: 'ورود دستی شناسه', alwaysVisible: true }])

watch([() => props.modelValue, () => props.options], ([value, options]) => {
  if (value === '') { if (!editingManual) manual.value = false; rememberedOption.value = null }
  else if (!manual.value) {
    const option = options.find(item => String(item.value) === String(value))
    if (option) rememberedOption.value = option
  }
}, { immediate: true })

function select(value) {
  manual.value = value === manualOption
  if (!manual.value) rememberedOption.value = props.options.find(option => option.value === value) || null
  if (!manual.value) emit('update:modelValue', value)
}

function enterId(event) {
  editingManual = true
  manual.value = true
  emit('update:modelValue', event.target.value)
  nextTick(() => { editingManual = false })
}
</script>

<template>
  <div class="base-id-select">
    <BaseSelect
      v-bind="$attrs"
      :id="id || generatedId"
      :model-value="selection"
      :options="choices"
      :aria-label="ariaLabel"
      :aria-required="required"
      :disabled="disabled"
      :searchable="searchable"
      :remote="remote"
      :loading="loading"
      :error="error"
      :has-more="hasMore"
      :search-label="searchLabel"
      :search-placeholder="searchPlaceholder"
      :search-query="searchQuery"
      :placeholder="placeholder"
      :empty-text="emptyText"
      :selected-label="showManual ? 'ورود دستی شناسه' : knownOption?.label || ''"
      @update:model-value="select"
      @search="emit('search', $event)"
      @update:search-query="emit('update:searchQuery', $event)"
      @search-submit="emit('search-submit', $event)"
      @open="emit('open')"
      @load-more="emit('load-more')"
      @retry="emit('retry')"
    />
    <input
      v-if="showManual"
      v-bind="$attrs"
      :value="modelValue"
      :aria-label="`شناسهٔ دستی ${ariaLabel}`"
      :disabled="disabled"
      :required="required"
      dir="ltr"
      inputmode="numeric"
      placeholder="شناسه را وارد کنید"
      @input="enterId"
    />
  </div>
</template>

<style scoped>
.base-id-select { display: grid; min-width: 0; gap: 8px; }
.base-id-select > input { width: 100%; min-height: 44px; border: 1px solid var(--border); border-radius: 12px; padding: 8px 12px; background: var(--surface-soft); color: var(--text); font: 12px var(--font-sans); }
.base-id-select > input:focus-visible { outline: 0; border-color: var(--control-focus-border); box-shadow: var(--control-focus-shadow); }
</style>
