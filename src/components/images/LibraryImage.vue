<script setup>
import { ref, watch } from 'vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import { readImage } from '../../services/images.js'

const props = defineProps({ source: { type: Object, default: null }, alt: { type: String, required: true }, retryable: Boolean })
const src = ref(''), error = ref(''), denied = ref(false), attempt = ref(0)
watch([() => props.source?.path, attempt], async ([path], previous, onCleanup) => {
  const request = new AbortController()
  let objectUrl
  onCleanup(() => {
    request.abort()
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  })
  src.value = ''
  error.value = ''
  denied.value = false
  if (!path) return
  try {
    const blob = await readImage(props.source, request.signal)
    if (request.signal.aborted) return
    objectUrl = URL.createObjectURL(blob)
    src.value = objectUrl
  } catch (cause) {
    if (request.signal.aborted) return
    denied.value = cause.status === 403
    error.value = cause.status === 403 ? 'مجوز دریافت تصویر را ندارید.' : 'دریافت تصویر انجام نشد.'
  }
}, { immediate: true })
</script>

<template>
  <span class="library-image">
    <span
      v-if="error || !source"
      class="library-image-fallback"
    >
      <BaseIcon name="gallery" /><span>{{ error || 'پیش‌نمایش در دسترس نیست' }}</span>
      <BaseButton
        v-if="retryable && error && !denied"
        variant="secondary"
        @click="attempt++"
      >تلاش دوباره</BaseButton>
    </span>
    <img
      v-else-if="src"
      :src="src"
      :alt="alt"
      @error="error = 'تصویر قابل نمایش نیست.'"
    />
    <BaseSkeleton
      v-else
      class="image-pending"
      aria-label="در حال دریافت تصویر"
    />
  </span>
</template>
