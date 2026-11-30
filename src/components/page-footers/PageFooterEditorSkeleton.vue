<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
defineProps({ breadcrumb: { type: Boolean, default: true } })
import '../../styles/page-footers.css'
</script>
<template>
  <div
    class="footer-editor-skeleton"
    aria-hidden="true"
  >
    <BaseSkeleton
      v-if="breadcrumb"
      style="width: 180px; height: 16px"
    />
    <BaseSkeleton style="width: 260px; height: 30px" />
    <div class="footer-editor-grid">
      <div class="footer-editor-main">
        <BaseCard
          v-for="(height, index) in [260, 430, 230]"
          :key="index"
          class="footer-form-section"
        >
          <BaseSkeleton style="width: 160px; height: 20px; margin-bottom: 24px" /><BaseSkeleton :style="{ height: `${height - 80}px` }" />
        </BaseCard>
      </div>
      <BaseCard class="footer-form-section">
        <BaseSkeleton style="width: 100px; height: 20px; margin-bottom: 24px" /><BaseSkeleton style="height: 210px" />
      </BaseCard>
    </div>
    <BaseSkeleton style="height: 76px" />
  </div>
</template>
