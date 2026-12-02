<script setup>
import { onMounted, onScopeDispose, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import { queuePostContent, readPostContentStatus } from '../../services/postContent.js'
import { toast } from '../../services/toast.js'

const props = defineProps({
  postId: { type: [String, Number], required: true },
  canRead: Boolean,
  canRequest: Boolean,
  disabled: Boolean,
})
const status = ref(null), pending = ref(false), error = ref('')
const request = new AbortController()

async function checkStatus() {
  if (!props.canRead || pending.value) return
  pending.value = true
  error.value = ''
  try {
    const { data } = await readPostContentStatus(props.postId, request.signal)
    if (!request.signal.aborted) status.value = data
  } catch (cause) {
    if (!request.signal.aborted && cause.code !== 'session_ended') error.value = cause.message
  } finally {
    pending.value = false
  }
}

async function queue() {
  if (!props.canRequest || pending.value || props.disabled) return
  pending.value = true
  error.value = ''
  try {
    const result = await queuePostContent(props.postId, request.signal)
    if (!request.signal.aborted) {
      status.value = { ...status.value, pending: true, failed: false }
      toast.success(result.message)
    }
  } catch (cause) {
    if (!request.signal.aborted && cause.code !== 'session_ended') error.value = cause.errors?.post?.[0] || cause.message
  } finally {
    pending.value = false
  }
}

onMounted(checkStatus)
onScopeDispose(() => request.abort())
</script>

<template>
  <div class="admin-field admin-form-wide">
    <div class="flex flex-wrap gap-2">
      <BaseButton
        v-if="canRequest"
        variant="secondary"
        :disabled="disabled || pending"
        :aria-busy="pending"
        @click="queue"
      >
        درخواست تولید یا بررسی معرفی
      </BaseButton>
      <BaseButton
        v-if="canRead"
        variant="secondary"
        :disabled="pending"
        @click="checkStatus"
      >
        تازه‌سازی وضعیت
      </BaseButton>
    </div>
    <small
      v-if="status"
      role="status"
    >{{ status.failed ? 'بررسی با خطا پایان یافت' : status.pending ? 'در صف بررسی' : status.reviewed_at ? 'بررسی انجام شده' : 'سابقهٔ بررسی خودکار وجود ندارد' }}</small>
    <small
      v-if="error"
      class="field-error"
      role="alert"
    >{{ error }}</small>
    <details v-if="status?.sources?.length">
      <summary>منابع معرفی خودکار</summary>
      <ul dir="ltr">
        <li
          v-for="source in status.sources"
          :key="source"
        >
          <a
            :href="source"
            target="_blank"
            rel="noopener noreferrer"
          >{{ source }}</a>
        </li>
      </ul>
    </details>
  </div>
</template>
