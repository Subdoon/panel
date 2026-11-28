<script setup>
import { computed } from 'vue'
import DashboardMetricCard from '../dashboard/DashboardMetricCard.vue'
import DashboardRegionSkeleton from '../dashboard/DashboardRegionSkeleton.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
const props = defineProps({ data: { type: Object, default: null }, loading: Boolean, error: { type: String, default: '' }, status: { type: Number, default: 0 } })
defineEmits(['retry'])
const formatter = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 })
const metrics = computed(() => props.data ? [
  { key: 'total_records', title: 'کل دسترسی‌ها', icon: 'shield-tick-bulk', accent: 'var(--primary)', caption: 'دسترسی‌های ثبت‌شده در سامانه' },
  { key: 'current_month_records', title: 'ثبت‌شده در ماه جاری', icon: 'calendar-bulk', accent: 'var(--success)', caption: 'ماه میلادی جاری، بر اساس زمان سرور' },
  { key: 'previous_month_records', title: 'ثبت‌شده در ماه قبل', icon: 'clock-bulk', accent: 'var(--amber)', caption: 'ماه میلادی قبل، بر اساس زمان سرور' },
  { key: 'current_month_growth_percent', title: 'رشد ماهانه', icon: 'chart-2-bulk', accent: props.data.current_month_growth_percent < 0 ? 'var(--danger)' : 'var(--cyan)', caption: 'تغییر ثبت دسترسی نسبت به ماه قبل' },
].map(metric => ({ ...metric, value: formatter.format(props.data[metric.key]), unit: metric.key === 'current_month_growth_percent' ? '٪' : 'دسترسی' })) : [])
</script>

<template>
  <section
    class="permission-stats"
    aria-label="آمار دسترسی‌ها"
    :aria-busy="loading"
  >
    <DashboardRegionSkeleton
      v-if="loading"
      variant="metrics"
      :metric-count="4"
      label="آمار دسترسی‌ها"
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
