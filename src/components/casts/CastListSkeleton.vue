<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
</script>
<template>
  <div
    class="cast-list-loading"
    role="status"
    aria-label="در حال دریافت هنرمندان"
  >
    <div class="cast-list-skeleton">
      <div
        v-for="row in 5"
        :key="row"
        class="cast-skeleton-row"
      >
        <BaseSkeleton class="cast-skeleton-image" /><div><BaseSkeleton style="width: 40%; height: 14px" /><BaseSkeleton style="width: 65%; height: 10px; margin-top: 12px" /></div><BaseSkeleton
          class="cast-skeleton-detail"
          style="width: 16%; height: 12px"
        /><BaseSkeleton style="width: 34px; height: 34px" />
      </div>
    </div>
    <div
      class="cast-mobile-cards"
      aria-hidden="true"
    >
      <div
        v-for="row in 4"
        :key="row"
        class="cast-mobile-card"
      >
        <header><BaseSkeleton class="cast-skeleton-image" /><div><BaseSkeleton style="width: 75%; height: 14px" /><BaseSkeleton style="width: 60%; height: 10px; margin-top: 12px" /></div><BaseSkeleton style="width: 46px; height: 28px" /></header>
        <BaseSkeleton style="width: 75px; height: 28px" /><BaseSkeleton style="width: 55%; height: 12px" /><BaseSkeleton style="height: 54px" /><BaseSkeleton style="height: 40px" />
      </div>
    </div>
  </div>
</template>
