<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
</script>
<template>
  <div
    class="age-rating-list-skeleton"
    role="status"
    aria-label="در حال دریافت رده‌های سنی"
  >
    <div
      v-for="row in 5"
      :key="row"
      class="age-rating-skeleton-row"
    >
      <BaseSkeleton class="age-rating-skeleton-image" /><div><BaseSkeleton style="width: 40%; height: 14px" /><BaseSkeleton style="width: 65%; height: 10px; margin-top: 12px" /></div><BaseSkeleton
        class="age-rating-skeleton-detail"
        style="width: 16%; height: 12px"
      /><BaseSkeleton style="width: 34px; height: 34px" />
    </div>
  </div>
</template>
