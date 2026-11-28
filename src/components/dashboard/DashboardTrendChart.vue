<script setup>
import { computed, ref, useId } from 'vue'
import BaseCard from '../base/BaseCard.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseSelect from '../base/BaseSelect.vue'
import ChartDataDialog from '../common/ChartDataDialog.vue'
import { useDashboardChart } from '../../composables/useDashboardChart.js'
import { formatApiDateTime as dashboardDate } from '../../utils/dates.js'
import { eventMetrics, formatDashboardNumber as formatValue } from '../../utils/dashboard.js'

const props = defineProps({ points: { type: Array, required: true } })
const selectedKey = defineModel('metric', { type: String, default: 'downloaded' })
const metricSelectId = useId()
const chartElement = ref(null)
const current = computed(() => eventMetrics.find(item => item.value === selectedKey.value))
const values = computed(() => props.points.map(point => BigInt(point[selectedKey.value])))
const total = computed(() => values.value.reduce((sum, count) => sum + count, 0n))
const peak = computed(() => values.value.reduce((max, count) => count > max ? count : max, 0n))
const empty = computed(() => peak.value === 0n)

useDashboardChart(chartElement, palette => ({
  textStyle: { fontFamily: palette.font },
  grid: { left: 16, right: 22, top: 22, bottom: 14, containLabel: true },
  tooltip: {
    trigger: 'axis', renderMode: 'richText', confine: true,
    backgroundColor: palette.surface, borderColor: palette.grid,
    textStyle: { fontFamily: palette.font, color: palette.text, fontSize: 11 },
    axisPointer: { type: 'line', lineStyle: { color: palette.muted, type: 'dashed' } },
    formatter: params => {
      const item = params[0]
      return item ? `${dashboardDate(props.points[item.dataIndex]?.date)}\n${formatValue(values.value[item.dataIndex])}` : ''
    },
  },
  xAxis: {
    type: 'category', boundaryGap: false, data: props.points.map(point => point.date),
    axisLine: { show: false }, axisTick: { show: false },
    axisLabel: { formatter: dashboardDate, color: palette.muted, fontFamily: palette.font, fontSize: 10, margin: 18, hideOverlap: true },
    splitNumber: 5,
  },
  yAxis: {
    type: 'value', minInterval: 1,
    axisLabel: { formatter: formatValue, color: palette.muted, fontFamily: palette.font, fontSize: 10 },
    splitLine: { lineStyle: { color: palette.grid, type: 'dashed' } },
  },
  series: [{
    name: current.value.label, type: 'line', smooth: .28, showSymbol: props.points.length === 1, symbol: 'circle', symbolSize: 8,
    data: values.value.map(Number),
    itemStyle: { color: palette[current.value.color], borderColor: palette.surface, borderWidth: 3 },
    lineStyle: { color: palette[current.value.color], width: 3 },
    areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
      { offset: 0, color: palette[current.value.color] }, { offset: 1, color: palette.surface },
    ] }, opacity: .16 },
    emphasis: { focus: 'series' },
  }],
}))
</script>

<template>
  <BaseCard class="dashboard-trend-card chart-card">
    <div class="card-heading">
      <div>
        <h2>روند فعالیت زیرنویس‌ها</h2><p class="dashboard-card-note">
          تعداد رویدادها در هر روز به وقت UTC
        </p>
      </div>
      <div class="select-wrap">
        <label
          :for="metricSelectId"
          class="sr-only"
        >شاخص نمودار</label>
        <BaseSelect
          :id="metricSelectId"
          v-model="selectedKey"
          :options="eventMetrics"
        />
      </div>
    </div>
    <div
      v-if="points.length && current"
      class="dashboard-chart-summary"
    >
      <div><span>مجموع {{ current.label }}</span><strong><bdi>{{ formatValue(total) }}</bdi></strong></div>
      <div class="dashboard-chart-peak">
        <span>بیشترین مقدار روزانه</span><strong><bdi>{{ formatValue(peak) }}</bdi></strong>
      </div>
    </div>
    <BaseEmptyState
      v-if="empty"
      compact
      heading-tag="h3"
      icon="chart-2-bulk"
      title="فعالیتی برای این شاخص ثبت نشده"
      description="شاخص یا بازهٔ دیگری را انتخاب کنید. داده‌های ثبت‌شده در اینجا نمایش داده می‌شوند."
    />
    <div
      v-show="!empty"
      ref="chartElement"
      class="dashboard-echart dashboard-echart--trend"
      role="img"
      :aria-label="`روند روزانهٔ ${current.label}، مجموع ${formatValue(total)} رویداد`"
    />
    <ChartDataDialog
      v-if="points.length"
      title="داده‌های روزانهٔ زیرنویس‌ها"
      description="مرز روزهای این گزارش بر اساس زمان هماهنگ جهانی (UTC) است."
    >
      <div
        class="table-scroll"
        role="region"
        aria-label="آمار روزانهٔ زیرنویس‌ها"
        tabindex="0"
      >
        <table>
          <caption class="sr-only">
            داده‌های تمام شاخص‌های بازه
          </caption>
          <thead>
            <tr>
              <th scope="col">
                تاریخ
              </th><th
                v-for="item in eventMetrics"
                :key="item.value"
                scope="col"
              >
                {{ item.label }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="point in points"
              :key="point.date"
            >
              <th scope="row">
                <bdi>{{ dashboardDate(point.date) }}</bdi>
              </th>
              <td
                v-for="item in eventMetrics"
                :key="item.value"
              >
                <bdi>{{ formatValue(point[item.value]) }}</bdi>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </ChartDataDialog>
  </BaseCard>
</template>
