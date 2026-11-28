<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
defineProps({ list: Boolean })
</script>
<template>
  <div
    :class="list ? 'posts-loading' : 'images-grid'"
    role="status"
    aria-busy="true"
    aria-label="در حال دریافت کتابخانه تصاویر"
  >
    <div
      v-for="index in 8"
      :key="index"
      :class="list ? 'posts-loading-row' : 'image-card'"
    >
      <BaseSkeleton :class="list ? 'images-list-skeleton' : 'image-card-skeleton'" />
      <div class="image-card-copy">
        <BaseSkeleton style="width: 80%; height: 13px" /><BaseSkeleton style="width: 55%; height: 10px; margin-top: 12px" />
      </div>
    </div>
  </div>
</template>
<style src="../../styles/images.css"></style>
