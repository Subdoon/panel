<script setup>
import { onBeforeUnmount, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import { refreshPostSubtitles } from '../../services/posts.js'
import { toast } from '../../services/toast.js'

const props = defineProps({ postId: { type: [String, Number], required: true }, disabled: Boolean })
const pending = ref(false)
const error = ref('')
const controller = new AbortController()
onBeforeUnmount(() => controller.abort())

async function refresh() {
  if (pending.value || props.disabled) return
  pending.value = true
  error.value = ''
  try {
    await refreshPostSubtitles(props.postId, { signal: controller.signal })
    if (!controller.signal.aborted) toast.success('درخواست به‌روزرسانی زیرنویس‌های این پست در صف قرار گرفت.')
  } catch (cause) {
    if (controller.signal.aborted || cause.code === 'session_ended') return
    error.value = cause.status === 404 ? 'این پست دیگر در دسترس نیست.' : cause.errors?.post?.join(' ') || cause.message
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="admin-field">
    <BaseButton
      variant="secondary"
      :disabled="disabled || pending"
      :aria-busy="pending"
      @click="refresh"
    >
      <BaseIcon name="refresh-arrow-01" />
      {{ pending ? 'در حال ارسال درخواست…' : 'به‌روزرسانی زیرنویس‌ها' }}
    </BaseButton>
    <small
      v-if="error"
      class="field-error"
      role="alert"
    >{{ error }}</small>
  </div>
</template>
