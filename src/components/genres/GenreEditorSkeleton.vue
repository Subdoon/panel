<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import '../../styles/genres.css'
defineProps({ breadcrumb: { type: Boolean, default: true } })
</script>
<template>
  <div
    class="genre-editor"
    role="status"
    aria-label="در حال دریافت اطلاعات ژانر"
  >
    <BaseSkeleton
      v-if="breadcrumb"
      style="width: 160px; height: 16px"
    /><BaseSkeleton style="height: 130px" /><BaseCard class="genre-editor-tabs">
      <BaseSkeleton
        v-for="tab in 4"
        :key="tab"
        style="width: 105px; height: 44px; flex: none"
      />
    </BaseCard><BaseCard class="genre-form-card">
      <BaseSkeleton style="width: 180px; height: 20px; margin-bottom: 24px" /><div class="admin-form-grid">
        <div><BaseSkeleton style="width: 90px; height: 12px; margin-bottom: 12px" /><BaseSkeleton style="height: 44px" /></div><div><BaseSkeleton style="width: 90px; height: 12px; margin-bottom: 12px" /><BaseSkeleton style="height: 44px" /></div>
      </div>
    </BaseCard>
  </div>
</template>
