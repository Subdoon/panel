<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import '../../styles/management.css'
import '../../styles/streaming-channels.css'
defineProps({ breadcrumb: { type: Boolean, default: true } })
</script>
<template>
  <div
    class="channel-editor"
    role="status"
    aria-label="در حال دریافت اطلاعات شبکه"
  >
    <BaseSkeleton
      v-if="breadcrumb"
      style="width: 160px; height: 16px"
    />
    <BaseSkeleton style="height: 130px" />
    <BaseCard class="channel-editor-tabs">
      <BaseSkeleton
        v-for="tab in 3"
        :key="tab"
        style="width: 110px; height: 44px; flex: none"
      />
    </BaseCard>
    <BaseCard class="channel-form-card">
      <BaseSkeleton style="width: 180px; height: 20px; margin-bottom: 24px" />
      <div class="admin-form-grid">
        <div
          v-for="field in 2"
          :key="field"
        >
          <BaseSkeleton style="width: 90px; height: 12px; margin-bottom: 12px" /><BaseSkeleton style="height: 44px" />
        </div>
      </div>
    </BaseCard>
    <BaseSkeleton style="height: 80px" />
  </div>
</template>
