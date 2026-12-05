<script setup>
import { computed, defineAsyncComponent, h, ref, useId } from 'vue'
import BaseCard from '../components/base/BaseCard.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import DashboardActivity from '../components/dashboard/DashboardActivity.vue'
import DashboardMetricCard from '../components/dashboard/DashboardMetricCard.vue'
import DashboardQuickAccess from '../components/dashboard/DashboardQuickAccess.vue'
import DashboardRegionSkeleton from '../components/dashboard/DashboardRegionSkeleton.vue'
import DashboardRegionState from '../components/dashboard/DashboardRegionState.vue'
import DashboardTopPosts from '../components/dashboard/DashboardTopPosts.vue'
import { useDashboard } from '../composables/useDashboard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { attentionLabels, dashboardCards, formatDashboardNumber, languages, periods } from '../utils/dashboard.js'
import '../styles/dashboard.css'

function loadChart(loader, variant, label) {
  return defineAsyncComponent({
    loader, delay: 0,
    loadingComponent: () => h(DashboardRegionSkeleton, { card: true, variant, label }),
  })
}
const DashboardContentCard = loadChart(() => import('../components/dashboard/DashboardContentCard.vue'), 'content', 'ترکیب کاتالوگ')
const trendTitle = 'روند بازدید و فعالیت زیرنویس‌ها'
const DashboardTrendChart = loadChart(() => import('../components/dashboard/DashboardTrendChart.vue'), 'trend', trendTitle)

const { period, language, pages, regions, allowed, filtered, loading, refresh } = useDashboard()
usePageLoading(loading)
const { summary, trends, attention, topPosts, activity } = regions
const periodId = useId()
const languageId = useId()
const metric = ref('downloaded')
const pending = computed(() => Object.entries(attentionLabels).filter(([key]) => attention.state.data?.[key] > 0))
</script>

<template>
  <div class="subdoon-dashboard dashboard-loaded">
    <div
      v-if="filtered || allowed('summary') || allowed('attention')"
      class="dashboard-controls"
    >
      <template v-if="filtered">
        <div class="dashboard-period">
          <label :for="periodId">بازهٔ گزارش فعالیت</label><BaseSelect
            :id="periodId"
            v-model="period"
            :options="periods"
          />
        </div>
        <div class="dashboard-period">
          <label :for="languageId">زبان زیرنویس</label><BaseSelect
            :id="languageId"
            v-model="language"
            :options="languages"
          />
        </div>
      </template>
      <BaseRefreshButton
        :loading="loading"
        label="به‌روزرسانی داشبورد"
        @click="refresh"
      />
    </div>

    <template v-if="allowed('summary')">
      <div class="dashboard-overview-heading">
        <span>نگاه سریع <small>آمار کل</small></span>
      </div>
      <DashboardRegionState
        :region="summary.state"
        label="خلاصهٔ عملکرد"
        variant="metrics"
        @retry="summary.load"
      >
        <div
          v-if="summary.state.data"
          class="metrics-grid"
        >
          <DashboardMetricCard
            v-for="card in dashboardCards(summary.state.data)"
            :key="card.title"
            :metric="card"
          />
        </div>
      </DashboardRegionState>
    </template>

    <div
      v-if="allowed('trends') || summary.state.data || summary.state.loading"
      class="dashboard-analytics-grid"
    >
      <template v-if="allowed('trends')">
        <DashboardRegionSkeleton
          v-if="trends.state.loading"
          card
          variant="trend"
          :label="trendTitle"
        />
        <BaseCard v-else-if="trends.state.error">
          <div class="card-heading">
            <h2>{{ trendTitle }}</h2>
          </div>
          <BaseErrorState
            :message="trends.state.error"
            :retryable="trends.state.status !== 403"
            @retry="trends.load"
          />
        </BaseCard>
        <DashboardTrendChart
          v-else-if="trends.state.data"
          v-model:metric="metric"
          :title="trendTitle"
          :points="trends.state.data"
        />
      </template>
      <DashboardRegionSkeleton
        v-if="summary.state.loading"
        card
        variant="content"
        label="ترکیب کاتالوگ"
      />
      <DashboardContentCard
        v-else-if="summary.state.data"
        :summary="summary.state.data"
      />
    </div>

    <div
      v-if="allowed('topPosts') || allowed('activity')"
      class="dashboard-feed-grid"
    >
      <DashboardTopPosts
        v-if="allowed('topPosts')"
        :region="topPosts.state"
        @retry="topPosts.load"
        @page="pages.topPosts.value = $event"
      />
      <DashboardActivity
        v-if="allowed('activity')"
        :region="activity.state"
        @retry="activity.load"
        @page="pages.activity.value = $event"
      />
    </div>

    <BaseCard v-if="allowed('attention')">
      <div class="card-heading">
        <h2>موارد نیازمند رسیدگی</h2>
      </div>
      <DashboardRegionState
        :region="attention.state"
        label="موارد نیازمند رسیدگی"
        variant="attention"
        @retry="attention.load"
      >
        <BaseEmptyState
          v-if="!pending.length"
          compact
          heading-tag="h3"
          icon="tick-circle"
          title="صف‌های رسیدگی خالی‌اند"
          description="در حال حاضر موردی در انتظار بررسی نیست."
        />
        <ul
          v-else
          class="dashboard-priority-list"
        >
          <li
            v-for="[key, label] in pending"
            :key="key"
            class="dashboard-priority-row"
          >
            <span
              class="dashboard-priority-marker"
              aria-hidden="true"
            /><strong>{{ label }}</strong><b>{{ formatDashboardNumber(attention.state.data[key]) }}</b>
          </li>
        </ul>
      </DashboardRegionState>
    </BaseCard>

    <DashboardQuickAccess />
  </div>
</template>
