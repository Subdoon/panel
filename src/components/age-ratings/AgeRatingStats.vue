<script setup>
import { computed } from 'vue'
import DashboardMetricCard from '../dashboard/DashboardMetricCard.vue'
import CatalogMetricsSkeleton from '../catalog/CatalogMetricsSkeleton.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import { ageRatingNumber } from '../../utils/ageRatings.js'
const props = defineProps({ data: { type: Object, default: null }, loading: Boolean, error: { type: String, default: '' }, status: { type: Number, default: 0 } })
defineEmits(['retry'])
const metrics = computed(() => props.data ? [
  { key: 'total_records', title: 'کل رده‌های سنی', icon: 'shield-tick-bulk', accent: 'var(--primary)', caption: 'تمام رده‌های سنی ثبت‌شده در آرشیو' },
  { key: 'current_month_records', title: 'رده‌های سنی این ماه', icon: 'calendar-bulk', accent: 'var(--success)', caption: 'ماه میلادی جاری، بر اساس زمان سرور' },
  { key: 'previous_month_records', title: 'رده‌های سنی ماه قبل', icon: 'clock-bulk', accent: 'var(--amber)', caption: 'ماه میلادی قبل، بر اساس زمان سرور' },
  { key: 'current_month_growth_percent', title: 'رشد ماهانه', icon: 'chart-2-bulk', accent: props.data.current_month_growth_percent < 0 ? 'var(--danger)' : 'var(--cyan)', caption: 'تغییر تعداد ثبت نسبت به ماه قبل' },
].map(item => ({ ...item, value: ageRatingNumber(props.data[item.key]), unit: item.key === 'current_month_growth_percent' ? '٪' : 'رده سنی' })) : [])
</script>
<template>
  <section
    class="catalog-metrics namatic-dashboard"
    aria-label="آمار رده‌های سنی"
    :aria-busy="loading"
  >
    <CatalogMetricsSkeleton
      v-if="loading"
      label="آمار رده‌های سنی"
    />
    <BaseErrorState
      v-else-if="error"
      :message="error"
      :retryable="status !== 403"
      @retry="$emit('retry')"
    />
    <div
      v-else-if="data"
      class="metrics-grid"
    >
      <DashboardMetricCard
        v-for="metric in metrics"
        :key="metric.key"
        :metric="metric"
      />
    </div>
  </section>
</template>
