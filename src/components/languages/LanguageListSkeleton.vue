<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
</script>
<template>
  <div
    class="language-list-skeleton"
    role="status"
    aria-label="در حال دریافت زبان‌ها"
  >
    <div
      v-for="row in 5"
      :key="row"
      class="language-skeleton-row"
    >
      <div><BaseSkeleton style="width: 50%; height: 14px" /><BaseSkeleton style="width: 30%; height: 10px; margin-top: 12px" /></div>
      <BaseSkeleton
        class="language-skeleton-detail"
        style="width: 16%; height: 12px"
      />
      <BaseSkeleton style="width: 55px; height: 26px" />
      <BaseSkeleton
        class="language-skeleton-detail"
        style="width: 16%; height: 12px"
      />
      <BaseSkeleton style="width: 70px; height: 34px" />
    </div>
  </div>
</template>
