<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
</script>
<template>
  <div
    class="genre-list-skeleton"
    role="status"
    aria-label="در حال دریافت ژانرها"
  >
    <div
      v-for="row in 5"
      :key="row"
      class="genre-skeleton-row"
    >
      <BaseSkeleton class="genre-skeleton-image" /><div><BaseSkeleton style="width: 40%; height: 14px" /><BaseSkeleton style="width: 65%; height: 10px; margin-top: 12px" /></div><BaseSkeleton
        class="genre-skeleton-detail"
        style="width: 16%; height: 12px"
      /><BaseSkeleton style="width: 34px; height: 34px" />
    </div>
  </div>
</template>
