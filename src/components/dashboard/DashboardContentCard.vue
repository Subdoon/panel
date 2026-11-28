<script setup>
import { computed, ref } from 'vue'
import BaseCard from '../base/BaseCard.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import { useDashboardChart } from '../../composables/useDashboardChart.js'
import { dashboardRatio, formatDashboardNumber, postTypeLabels, languageLabels } from '../../utils/dashboard.js'

const props = defineProps({ summary: { type: Object, required: true } })
const chartElement = ref(null)
const colors = { movie: 'blue', tv_show: 'cyan', mini_series: 'amber' }
const distribution = computed(() => Object.entries(postTypeLabels).map(([key, label]) => ({
  key, label, value: props.summary.posts_by_type[key], color: colors[key],
})))
useDashboardChart(chartElement, palette => ({
  tooltip: { trigger: 'item', renderMode: 'richText', confine: true, backgroundColor: palette.surface, borderColor: palette.grid,
    textStyle: { fontFamily: palette.font, color: palette.text, fontSize: 11 },
    formatter: item => `${item.name}: ${formatDashboardNumber(item.value)} عنوان`,
  },
  series: [{ type: 'pie', radius: ['72%', '90%'], center: ['50%', '50%'], padAngle: 4,
    label: { show: false }, emphasis: { scaleSize: 5 }, itemStyle: { borderRadius: 6 },
    data: distribution.value.filter(item => item.value > 0).map(item => ({ name: item.label, value: item.value, itemStyle: { color: palette[item.color] } })),
  }],
}))
</script>

<template>
  <BaseCard class="dashboard-content-card">
    <div class="card-heading">
      <div>
        <h2>ترکیب کاتالوگ</h2><p class="dashboard-card-note">
          عناوین به تفکیک نوع اثر
        </p>
      </div><span class="dashboard-heading-icon"><BaseIcon name="gallery" /></span>
    </div>
    <div
      v-show="summary.posts > 0"
      class="dashboard-donut-wrap"
    >
      <div
        ref="chartElement"
        class="dashboard-echart dashboard-echart--donut"
        role="img"
        aria-label="نمودار ترکیب محتوا؛ مقادیر هر نوع در فهرست زیر آمده است."
      />
      <div
        class="dashboard-donut-label"
        aria-hidden="true"
      >
        <strong>{{ formatDashboardNumber(summary.posts) }}</strong><span>عنوان در کتابخانه</span>
      </div>
    </div>
    <BaseEmptyState
      v-if="!summary.posts"
      compact
      heading-tag="h3"
      icon="gallery"
      title="کتابخانه هنوز خالی است"
      description="ترکیب فیلم‌ها و سریال‌ها پس از ثبت محتوا نمایش داده می‌شود."
    />
    <ul
      v-else
      class="dashboard-content-legend"
    >
      <li
        v-for="item in distribution"
        :key="item.key"
      >
        <span><i :class="`dashboard-dot dot-${item.color}`" />{{ item.label }}</span><strong>{{ formatDashboardNumber(item.value) }}</strong>
      </li>
    </ul>
    <div class="dashboard-content-statuses">
      <h3>زیرنویس‌های منتشرشده به تفکیک زبان</h3>
      <div
        v-for="(label, language) in languageLabels"
        :key="language"
        class="dashboard-content-status"
      >
        <span>{{ label }}</span><strong>{{ formatDashboardNumber(summary.published_subtitles_by_language[language]) }}</strong>
        <div
          class="dashboard-progress"
          aria-hidden="true"
        >
          <i :style="{ width: `${dashboardRatio(summary.published_subtitles_by_language[language], summary.published_subtitles)}%` }" />
        </div>
      </div>
    </div>
  </BaseCard>
</template>
