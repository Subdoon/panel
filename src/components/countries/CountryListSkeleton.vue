<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
</script>
<template>
  <div
    class="country-list-skeleton"
    role="status"
    aria-label="در حال دریافت کشورها"
  >
    <div
      v-for="index in 5"
      :key="index"
      class="country-skeleton-row"
    >
      <BaseSkeleton class="country-skeleton-symbol" />
      <div><BaseSkeleton style="width: 65%; height: 14px" /><BaseSkeleton style="width: 40%; height: 10px; margin-top: 12px" /></div>
      <BaseSkeleton
        class="country-skeleton-detail"
        style="width: 15%; height: 12px"
      />
      <BaseSkeleton style="width: 64px; height: 32px" />
    </div>
  </div>
</template>
