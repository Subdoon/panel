<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
import DashboardRegionSkeleton from './DashboardRegionSkeleton.vue'
import '../../styles/dashboard.css'
</script>

<template>
  <div
    class="subdoon-dashboard"
    role="status"
    aria-label="در حال دریافت پیشخوان"
    aria-busy="true"
  >
    <div
      class="dashboard-controls"
      aria-hidden="true"
    >
      <BaseSkeleton class="filter-placeholder" /><BaseSkeleton class="filter-placeholder" />
      <BaseSkeleton class="refresh-placeholder" />
    </div>
    <DashboardRegionSkeleton
      variant="metrics"
      label="خلاصهٔ عملکرد"
    />
    <div class="dashboard-analytics-grid">
      <DashboardRegionSkeleton
        card
        variant="trend"
        label="روند فعالیت زیرنویس‌ها"
      />
      <DashboardRegionSkeleton
        card
        variant="content"
        label="ترکیب کاتالوگ"
      />
    </div>
  </div>
</template>

<style scoped>
.filter-placeholder { width: min(30%, 154px); height: 36px; }
.refresh-placeholder { width: 36px; height: 36px; }
</style>
