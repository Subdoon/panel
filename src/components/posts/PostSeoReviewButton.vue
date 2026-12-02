<script setup>
import { onScopeDispose, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import { queuePostSeo } from '../../services/postSeo.js'
import { toast } from '../../services/toast.js'

const props = defineProps({ postId: { type: [String, Number], required: true }, disabled: Boolean })
const pending = ref(false), error = ref('')
const request = new AbortController()
onScopeDispose(() => request.abort())

async function queue() {
  if (pending.value || props.disabled) return
  pending.value = true
  error.value = ''
  try {
    const result = await queuePostSeo(props.postId, request.signal)
    if (!request.signal.aborted) toast.success(result.message)
  } catch (cause) {
    if (!request.signal.aborted && cause.code !== 'session_ended') {
      error.value = cause.errors?.post?.[0] || cause.message
    }
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="admin-field admin-form-wide">
    <BaseButton
      variant="secondary"
      :disabled="disabled || pending"
      :aria-busy="pending"
      @click="queue"
    >
      {{ pending ? 'در حال ثبت…' : 'درخواست بررسی سئو' }}
    </BaseButton>
    <small
      v-if="error"
      class="field-error"
      role="alert"
    >{{ error }}</small>
  </div>
</template>
