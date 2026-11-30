<script setup>
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseSelect from '../base/BaseSelect.vue'
import { footerMatchTypes, footerNumber, normalizeFooterPath } from '../../utils/pageFooters.js'
const props = defineProps({ modelValue: { type: Array, required: true }, errors: { type: Object, default: () => ({}) }, disabled: Boolean })
const emit = defineEmits(['update:modelValue', 'change'])
const keys = new WeakMap(); let nextKey = 0
function targetKey(target) { if (!keys.has(target)) keys.set(target, ++nextKey); return keys.get(target) }
function add() { emit('change'); emit('update:modelValue', [...props.modelValue, { url: '', match_type: 'exact' }]) }
function remove(index) { emit('change'); emit('update:modelValue', props.modelValue.filter((_, itemIndex) => itemIndex !== index)) }
function preview(target) {
  if (!target.url.trim()) return 'مسیر صفحه را وارد کنید؛ مانند /privacy-policy.'
  try {
    const path = normalizeFooterPath(target.url)
    return target.match_type === 'exact' ? `فقط صفحهٔ ${path}` : path === '/' ? 'تمام صفحه‌های سایت، شامل صفحهٔ اصلی' : `صفحهٔ ${path} و زیرمسیرهای آن؛ مانند ${path}/example`
  } catch { return 'پس از وارد کردن مسیر معتبر، محدوده نمایش اینجا مشخص می‌شود.' }
}
function global() {
  emit('change')
  if (!props.modelValue.some(target => target.url.trim() === '/' && target.match_type === 'prefix')) emit('update:modelValue', [...props.modelValue.filter(target => target.url.trim() && target.url.trim() !== '/'), { url: '/', match_type: 'prefix' }])
}
</script>
<template>
  <div class="footer-target-editor">
    <div class="footer-target-tools">
      <p>هر مسیر را یک بار اضافه کنید. برای نمایش سراسری از «همهٔ سایت» استفاده کنید.</p>
      <div>
        <BaseButton
          variant="secondary"
          :disabled="disabled"
          @click="global"
        >
          <BaseIcon name="global" />همهٔ سایت
        </BaseButton>
        <BaseButton
          variant="secondary"
          :disabled="disabled"
          @click="add"
        >
          <BaseIcon name="add" />افزودن مسیر
        </BaseButton>
      </div>
    </div>
    <p
      v-if="errors.targets"
      class="field-error"
      role="alert"
    >
      {{ [errors.targets].flat().join(' ') }}
    </p>
    <article
      v-for="(target, index) in modelValue"
      :key="targetKey(target)"
      class="footer-target-row"
    >
      <BaseFormField
        v-slot="{ control }"
        :label="`مسیر نمایش ${footerNumber(index + 1)}`"
        :error="errors[`targets.${index}.url`] || errors[`targets.${index}`]"
        required
      >
        <input
          v-bind="control"
          v-model="target.url"
          dir="ltr"
          autocomplete="off"
          placeholder="/privacy-policy"
          :disabled="disabled"
          @input="emit('change')"
        />
      </BaseFormField>
      <BaseFormField
        v-slot="{ control }"
        label="محدوده نمایش"
        :error="errors[`targets.${index}.match_type`]"
      >
        <BaseSelect
          v-bind="control"
          v-model="target.match_type"
          :options="footerMatchTypes"
          :disabled="disabled"
          @update:model-value="emit('change')"
        />
      </BaseFormField>
      <button
        class="management-icon-button is-danger"
        type="button"
        :disabled="disabled || modelValue.length <= 1"
        :aria-label="`حذف مسیر ${footerNumber(index + 1)}`"
        @click="remove(index)"
      >
        <BaseIcon name="trash" />
      </button>
      <p
        class="footer-target-preview"
        dir="auto"
      >
        <BaseIcon :name="target.url.trim() === '/' && target.match_type === 'prefix' ? 'global' : 'link'" />{{ preview(target) }}
      </p>
    </article>
  </div>
</template>
