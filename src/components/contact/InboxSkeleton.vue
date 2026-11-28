<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
import '../../styles/contact-inbox.css'

defineProps({ region: { type: String, default: 'workspace' } })
</script>

<template>
  <div
    class="inbox-skeleton"
    :class="{ 'contact-inbox': region === 'workspace' }"
    role="status"
    aria-label="در حال دریافت پیام‌ها"
  >
    <div
      v-if="region !== 'reader'"
      class="inbox-sk-list"
    >
      <BaseSkeleton
        v-for="row in 5"
        :key="row"
        class="inbox-sk-row"
      />
    </div>
    <div
      v-if="region !== 'list'"
      class="inbox-sk-reader"
    >
      <BaseSkeleton class="inbox-sk-title" />
      <BaseSkeleton
        v-for="line in 3"
        :key="line"
        class="inbox-sk-line"
      />
    </div>
  </div>
</template>
