<script setup>
import BaseButton from './BaseButton.vue'

defineProps({ message: { type: String, default: 'دریافت اطلاعات انجام نشد. لطفاً دوباره تلاش کنید.' }, retryable: Boolean })
defineEmits(['retry'])
</script>

<template>
  <div
    class="error-state"
    role="alert"
  >
    <h2>مشکلی پیش آمد</h2>
    <p>{{ message }}</p>
    <BaseButton
      v-if="retryable"
      class="mt-4"
      variant="secondary"
      @click="$emit('retry')"
    >
      تلاش دوباره
    </BaseButton>
  </div>
</template>
