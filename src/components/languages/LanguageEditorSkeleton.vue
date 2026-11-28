<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import '../../styles/languages.css'
defineProps({ breadcrumb: { type: Boolean, default: true } })
</script>
<template>
  <div
    class="language-editor-skeleton"
    role="status"
    aria-label="در حال دریافت اطلاعات زبان"
  >
    <BaseSkeleton
      v-if="breadcrumb"
      style="width: 170px; height: 18px"
    />
    <div class="language-editor-workspace">
      <BaseCard class="language-form-card">
        <BaseSkeleton style="width: 150px; height: 22px" /><BaseSkeleton style="width: 70%; height: 12px; margin-top: 12px" />
        <div class="language-skeleton-fields">
          <BaseSkeleton style="height: 88px" /><BaseSkeleton style="height: 112px" />
        </div>
        <div class="language-save-bar">
          <BaseSkeleton style="width: 160px; height: 44px" /><BaseSkeleton style="width: 100px; height: 44px" />
        </div>
      </BaseCard>
      <BaseCard class="language-record-card">
        <BaseSkeleton style="width: 120px; height: 20px" /><BaseSkeleton
          v-for="row in 3"
          :key="row"
          style="height: 40px; margin-top: 22px"
        />
      </BaseCard>
    </div>
  </div>
</template>
