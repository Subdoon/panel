<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import '../../styles/catalog-metrics.css'

defineProps({ label: { type: String, default: 'دریافت آمار کاتالوگ' } })
</script>

<template>
  <div
    role="status"
    :aria-label="label"
    aria-busy="true"
  >
    <div
      class="metrics-grid"
      aria-hidden="true"
    >
      <BaseCard
        v-for="index in 4"
        :key="index"
        class="metric-card loading-metric"
      >
        <div class="loading-metric-head">
          <BaseSkeleton class="loading-line loading-metric-label" />
          <BaseSkeleton class="loading-metric-icon" />
          <BaseSkeleton class="loading-metric-value" />
        </div>
        <BaseSkeleton class="loading-line loading-metric-detail" />
        <div class="loading-metric-footer">
          <BaseSkeleton class="loading-line" />
          <BaseSkeleton class="loading-line loading-count" />
        </div>
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.loading-line { width: 100px; max-width: 100%; height: 11px; }
.loading-count { width: 32px; }
.loading-metric::before { display: none; }
.loading-metric-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; }
.loading-metric-label { align-self: center; width: 75%; }
.loading-metric-icon { grid-column: 2; grid-row: span 2; width: 52px; height: 52px; border-radius: 17px; }
.loading-metric-value { width: 65%; height: 30px; }
.loading-metric-detail { width: 60%; height: 9px; margin-block: 12px; }
.loading-metric-footer { display: flex; justify-content: space-between; gap: 12px; margin-block-start: auto; padding-block-start: 12px; }
.loading-metric-footer .loading-line { height: 9px; }
@media (max-width: 700px) {
  .loading-metric-icon { grid-row: 1; width: 32px; height: 32px; border-radius: 11px; }
  .loading-metric-value { grid-column: 1 / -1; width: 55%; height: 30px; }
  .loading-metric-detail { width: 80%; }
  .loading-metric-footer > .loading-line:first-child { width: 65%; }
}
</style>
