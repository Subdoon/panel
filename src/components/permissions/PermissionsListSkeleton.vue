<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
</script>

<template>
  <div
    class="permission-list-skeleton"
    role="status"
    aria-label="دریافت فهرست دسترسی‌ها"
    aria-busy="true"
  >
    <div
      v-for="index in 6"
      :key="index"
      class="permission-skeleton-row"
      aria-hidden="true"
    >
      <BaseSkeleton class="permission-skeleton-method" />
      <div><BaseSkeleton style="width: 74%; height: 13px" /><BaseSkeleton style="width: 45%; height: 10px; margin-top: 13px" /></div>
      <BaseSkeleton class="permission-skeleton-description" />
      <BaseSkeleton style="width: 34px; height: 34px; border-radius: 10px" />
    </div>
  </div>
</template>
