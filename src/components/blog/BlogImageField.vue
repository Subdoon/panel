<script setup>
import { ref, useId } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BlogAssetImage from './BlogAssetImage.vue'
import BlogImagePicker from './BlogImagePicker.vue'
import BlogImageGuide from './BlogImageGuide.vue'
import { useBlogAccess } from '../../composables/useBlog.js'
defineProps({ modelValue: { type: String, default: null }, label: { type: String, required: true }, disabled: Boolean, recommendation: { type: Object, default: null } })
defineEmits(['update:modelValue', 'busy'])
const can = useBlogAccess(), picker = ref(false)
const id = useId()
</script>
<template>
  <div
    class="blog-field blog-image-field"
    role="group"
    :aria-labelledby="`${id}-label`"
    :aria-describedby="recommendation ? `${id}-guide` : undefined"
  >
    <span :id="`${id}-label`">{{ label }}</span><BlogImageGuide
      :id="`${id}-guide`"
      :recommendation="recommendation"
    /><BlogAssetImage
      v-if="modelValue"
      :asset-id="modelValue"
      :alt="label"
    /><div class="blog-actions">
      <BaseButton
        v-if="can('assets.index') || can('assets.store')"
        variant="secondary"
        :disabled="disabled"
        :aria-describedby="recommendation ? `${id}-guide` : undefined"
        @click="picker = true"
      >
        {{ modelValue ? 'تغییر تصویر' : 'انتخاب تصویر' }}
      </BaseButton><button
        v-if="modelValue"
        type="button"
        class="blog-text-button"
        :disabled="disabled"
        @click="$emit('update:modelValue', null)"
      >
        حذف از محتوا
      </button>
    </div><input
      :value="modelValue"
      :aria-label="`شناسهٔ ${label}`"
      :aria-describedby="recommendation ? `${id}-guide` : undefined"
      dir="ltr"
      :disabled="disabled"
      placeholder="UUID تصویر · اختیاری"
      @input="$emit('update:modelValue', $event.target.value || null)"
    /><BlogImagePicker
      v-if="picker"
      :recommendation="recommendation"
      @close="picker = false"
      @busy="$emit('busy', $event)"
      @select="$emit('update:modelValue', $event.id)"
    />
  </div>
</template>
