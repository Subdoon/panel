<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
</script>
<template>
  <div
    class="channel-list-skeleton"
    role="status"
    aria-label="در حال دریافت شبکه‌ها"
  >
    <div
      v-for="row in 5"
      :key="row"
      class="channel-skeleton-row"
    >
      <div><BaseSkeleton style="width: 45%; height: 14px" /><BaseSkeleton style="width: 65%; height: 10px; margin-top: 12px" /></div>
      <BaseSkeleton
        class="channel-skeleton-detail"
        style="width: 15%; height: 12px"
      />
      <BaseSkeleton style="width: 70px; height: 34px" />
    </div>
  </div>
</template>
