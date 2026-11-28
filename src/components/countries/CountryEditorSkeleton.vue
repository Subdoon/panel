<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import '../../styles/management.css'
import '../../styles/countries.css'
defineProps({ breadcrumb: { type: Boolean, default: true } })
</script>
<template>
  <div
    class="country-editor"
    role="status"
    aria-label="در حال دریافت اطلاعات کشور"
  >
    <BaseSkeleton
      v-if="breadcrumb"
      style="width: 160px; height: 16px"
    />
    <BaseSkeleton style="height: 110px" />
    <div class="country-editor-workspace">
      <div class="country-editor-main">
        <div
          class="base-card country-editor-tabs"
          aria-hidden="true"
        >
          <BaseSkeleton
            v-for="index in 3"
            :key="index"
            style="flex: 1; height: 44px"
          />
        </div>
        <BaseCard class="country-form-card">
          <BaseSkeleton style="width: 45%; height: 20px; margin-bottom: 28px" />
          <div class="admin-form-grid">
            <div
              v-for="index in 2"
              :key="index"
            >
              <BaseSkeleton style="width: 35%; height: 12px; margin-bottom: 14px" />
              <BaseSkeleton style="height: 48px" />
              <BaseSkeleton style="width: 75%; height: 10px; margin-top: 14px" />
            </div>
          </div>
        </BaseCard>
      </div>
      <BaseCard class="country-form-card">
        <BaseSkeleton style="height: 130px" /><BaseSkeleton style="height: 16px; margin-top: 24px" />
      </BaseCard>
    </div>
    <BaseSkeleton style="height: 76px" />
  </div>
</template>
