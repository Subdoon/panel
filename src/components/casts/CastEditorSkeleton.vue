<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import '../../styles/casts.css'
import '../../styles/management.css'
defineProps({ breadcrumb: { type: Boolean, default: true } })
</script>
<template>
  <div
    class="cast-editor"
    role="status"
    aria-label="در حال دریافت اطلاعات هنرمند"
  >
    <BaseSkeleton
      v-if="breadcrumb"
      style="width: 160px; height: 16px"
    /><BaseSkeleton style="height: 145px" />
    <BaseCard
      class="cast-editor-tabs"
      aria-hidden="true"
    >
      <BaseSkeleton
        v-for="index in 4"
        :key="index"
        style="width: 105px; height: 44px; flex: none"
      />
    </BaseCard>
    <BaseCard class="cast-form-card">
      <BaseSkeleton style="width: 180px; height: 20px; margin-bottom: 24px" />
      <div class="admin-form-grid">
        <div
          v-for="field in 4"
          :key="field"
        >
          <BaseSkeleton style="width: 90px; height: 12px; margin-bottom: 12px" /><BaseSkeleton style="height: 46px" />
        </div>
      </div>
    </BaseCard>
    <div
      class="editor-save-bar"
      aria-hidden="true"
    >
      <BaseSkeleton style="width: 35%; height: 16px" /><BaseSkeleton style="width: 150px; height: 42px" />
    </div>
  </div>
</template>
