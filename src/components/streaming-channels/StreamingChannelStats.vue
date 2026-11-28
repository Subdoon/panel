<script setup>
import { computed } from 'vue'
import DashboardMetricCard from '../dashboard/DashboardMetricCard.vue'
import CatalogMetricsSkeleton from '../catalog/CatalogMetricsSkeleton.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import { channelNumber } from '../../utils/streamingChannels.js'
const props = defineProps({ data: { type: Object, default: null }, loading: Boolean, error: { type: String, default: '' }, status: { type: Number, default: 0 } })
defineEmits(['retry'])
const metrics = computed(() => props.data ? [
  { key: 'total_records', title: 'کل شبکه‌ها', icon: 'video-play-bulk', accent: 'var(--primary)', caption: 'تمام شبکه‌های ثبت‌شده در آرشیو' },
  { key: 'current_month_records', title: 'شبکه‌های این ماه', icon: 'calendar-bulk', accent: 'var(--success)', caption: 'ماه میلادی جاری، بر اساس زمان سرور' },
  { key: 'previous_month_records', title: 'شبکه‌های ماه قبل', icon: 'clock-bulk', accent: 'var(--amber)', caption: 'ماه میلادی قبل، بر اساس زمان سرور' },
  { key: 'current_month_growth_percent', title: 'رشد ماهانه', icon: 'chart-2-bulk', accent: props.data.current_month_growth_percent < 0 ? 'var(--danger)' : 'var(--cyan)', caption: 'تغییر تعداد ثبت نسبت به ماه قبل' },
].map(item => ({ ...item, value: channelNumber(props.data[item.key]), unit: item.key === 'current_month_growth_percent' ? '٪' : 'شبکه' })) : [])
</script>
<template>
  <section
    class="catalog-metrics namatic-dashboard"
    aria-label="آمار شبکه‌ها"
    :aria-busy="loading"
  >
    <CatalogMetricsSkeleton
      v-if="loading"
      label="آمار شبکه‌ها"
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
