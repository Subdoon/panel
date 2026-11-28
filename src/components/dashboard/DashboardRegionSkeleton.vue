<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'

defineProps({
  variant: {
    type: String,
    required: true,
    validator: value => ['metrics', 'trend', 'content', 'attention', 'ranking', 'activity'].includes(value),
  },
  card: { type: Boolean, default: false },
  label: { type: String, default: 'اطلاعات داشبورد' },
  metricCount: { type: Number, default: 5 },
})

const widths = ['72%', '54%', '64%', '46%', '60%']
</script>

<template>
  <component
    :is="card ? BaseCard : 'div'"
    class="dashboard-loading"
    :class="[`dashboard-loading--${variant}`, { 'dashboard-trend-card': card && variant === 'trend' }]"
    role="status"
    aria-busy="true"
    :aria-label="`دریافت ${label}`"
  >
    <div aria-hidden="true">
      <div
        v-if="card"
        class="card-heading"
      >
        <div class="loading-heading-copy">
          <BaseSkeleton class="loading-title" />
          <BaseSkeleton class="loading-subtitle" />
        </div>
        <BaseSkeleton :class="variant === 'trend' ? 'loading-select' : 'loading-heading-icon'" />
      </div>

      <div
        v-if="variant === 'metrics'"
        class="metrics-grid"
      >
        <BaseCard
          v-for="index in metricCount"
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

      <template v-else-if="variant === 'trend'">
        <div class="dashboard-chart-summary loading-chart-summary">
          <div><BaseSkeleton class="loading-line" /><BaseSkeleton class="loading-chart-value" /></div>
          <div class="dashboard-chart-peak">
            <BaseSkeleton class="loading-line" /><BaseSkeleton class="loading-chart-value loading-chart-value--small" />
          </div>
        </div>
        <div class="loading-chart">
          <div class="loading-chart-scale">
            <BaseSkeleton
              v-for="tick in 5"
              :key="tick"
              class="loading-axis-label"
            />
          </div>
          <div class="loading-chart-grid">
            <span
              v-for="line in 5"
              :key="line"
            />
          </div>
          <div class="loading-chart-dates">
            <BaseSkeleton
              v-for="tick in 5"
              :key="tick"
              class="loading-axis-label"
            />
          </div>
        </div>
        <div class="loading-chart-footer">
          <BaseSkeleton class="loading-chart-button" />
        </div>
      </template>

      <template v-else-if="variant === 'content'">
        <div class="dashboard-donut-wrap loading-donut">
          <BaseSkeleton class="loading-donut-ring" />
          <div class="loading-donut-copy">
            <BaseSkeleton class="loading-donut-value" /><BaseSkeleton class="loading-line" />
          </div>
        </div>
        <div class="loading-content-legend">
          <BaseSkeleton
            v-for="item in 3"
            :key="item"
            class="loading-line"
          />
        </div>
        <div class="dashboard-content-statuses">
          <div
            v-for="item in 3"
            :key="item"
            class="loading-status"
          >
            <BaseSkeleton class="loading-line" /><BaseSkeleton class="loading-line loading-count" /><BaseSkeleton class="loading-progress" />
          </div>
        </div>
      </template>

      <div
        v-else-if="variant === 'attention'"
        class="loading-priorities"
      >
        <div
          v-for="(width, index) in widths.slice(0, 4)"
          :key="index"
          class="loading-priority"
        >
          <BaseSkeleton class="loading-priority-marker" />
          <div class="loading-row-copy">
            <BaseSkeleton
              class="loading-line"
              :style="{ width }"
            /><BaseSkeleton class="loading-row-meta" />
          </div>
          <BaseSkeleton class="loading-row-count" />
        </div>
      </div>

      <div
        v-else-if="variant === 'ranking'"
        class="loading-ranking"
      >
        <div class="loading-ranking-head">
          <BaseSkeleton class="loading-line loading-count" /><BaseSkeleton class="loading-line" /><BaseSkeleton class="loading-line" />
        </div>
        <div
          v-for="(width, index) in widths"
          :key="index"
          class="loading-ranking-row"
        >
          <BaseSkeleton class="loading-rank" />
          <div class="loading-row-copy">
            <BaseSkeleton
              class="loading-line"
              :style="{ width }"
            /><BaseSkeleton class="loading-row-meta" />
          </div>
          <div class="loading-ranking-count">
            <BaseSkeleton class="loading-row-count" /><BaseSkeleton class="loading-progress" />
          </div>
        </div>
      </div>

      <div
        v-else-if="variant === 'activity'"
        class="loading-timeline"
      >
        <div
          v-for="(width, index) in widths"
          :key="index"
          class="loading-event"
        >
          <BaseSkeleton class="loading-event-icon" />
          <div class="loading-row-copy">
            <div class="loading-event-meta">
              <BaseSkeleton class="loading-event-type" /><BaseSkeleton class="loading-row-meta" />
            </div>
            <BaseSkeleton
              class="loading-line"
              :style="{ width }"
            />
          </div>
        </div>
      </div>
    </div>
  </component>
</template>

<style scoped>
.dashboard-loading { min-width: 0; }
.dashboard-loading :where(.skeleton) { min-height: 0; border-radius: 5px; }
.loading-line { width: 100px; max-width: 100%; height: 11px; }
.loading-count { width: 32px; }
.loading-heading-copy { display: grid; flex: 1; gap: 12px; min-width: 0; padding-block: 5px; }
.loading-title { width: 116px; max-width: 100%; height: 16px; }
.loading-subtitle { width: 175px; max-width: 100%; height: 9px; }
.loading-heading-icon { flex: none; width: 34px; height: 34px; border-radius: 11px; }
.loading-select { flex: none; width: 140px; max-width: 40%; height: 36px; border-radius: 9px; }
.loading-metric::before { display: none; }
.loading-metric-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; }
.loading-metric-label { align-self: center; width: 75%; }
.loading-metric-icon { grid-column: 2; grid-row: span 2; width: 52px; height: 52px; border-radius: 17px; }
.loading-metric-value { width: 65%; height: 30px; }
.loading-metric-detail { width: 60%; height: 9px; margin-block: 12px; }
.loading-metric-footer { display: flex; justify-content: space-between; gap: 12px; margin-block-start: auto; padding-block-start: 12px; }
.loading-metric-footer .loading-line { height: 9px; }
.loading-chart-summary { margin-block: 3px 8px; }
.loading-chart-value { width: 115px; height: 36px; margin-block-start: 12px; }
.loading-chart-value--small { width: 70px; height: 26px; }
.loading-chart { display: grid; grid-template-columns: 27px minmax(0, 1fr); grid-template-rows: 1fr 10px; gap: 20px 14px; height: 265px; margin-inline: 24px; padding-block: 24px 6px; direction: ltr; }
.loading-chart-scale, .loading-chart-grid { display: flex; flex-direction: column; justify-content: space-between; }
.loading-axis-label { width: 24px; height: 7px; }
.loading-chart-grid { border-inline-start: 1px solid var(--border); }
.loading-chart-grid span { border-block-start: 1px dashed var(--border); }
.loading-chart-dates { grid-column: 2; display: flex; justify-content: space-between; }
.loading-chart-footer { display: flex; justify-content: flex-end; padding: 16px 22px; }
.loading-chart-button { width: 145px; height: 32px; border-radius: 9px; }
.loading-donut { display: grid; place-items: center; }
.loading-donut-ring { position: absolute; inset: 0; border-radius: 50%; mask: radial-gradient(transparent 57%, #000 58%); }
.loading-donut-copy { display: grid; justify-items: center; gap: 12px; }
.loading-donut-value { width: 65px; height: 30px; }
.loading-donut-copy .loading-line { width: 85px; height: 9px; }
.loading-content-legend { display: flex; justify-content: center; gap: 16px; padding: 8px 22px 20px; }
.loading-content-legend .loading-line { width: 58px; height: 9px; }
.loading-status { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; }
.loading-status > .loading-line:first-child { width: 65%; }
.loading-progress { grid-column: 1 / -1; width: 100%; height: 4px; }
.loading-priorities { display: grid; gap: 8px; padding: 0 22px 20px; }
.loading-priority { display: flex; align-items: center; gap: 10px; min-height: 61px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 12px; }
.loading-priority-marker { flex: none; width: 3px; height: 26px; }
.loading-row-copy { display: grid; flex: 1; min-width: 0; gap: 10px; }
.loading-row-meta { width: 52px; height: 8px; }
.loading-row-count { flex: none; width: 30px; height: 18px; }
.loading-ranking-head, .loading-ranking-row { display: grid; grid-template-columns: 28px minmax(0, 1fr) 64px; align-items: center; gap: 12px; padding-inline: 18px; }
.loading-ranking-head { min-height: 40px; background: var(--surface-soft); }
.loading-ranking-head .loading-line { width: 60%; height: 8px; }
.loading-ranking-row { min-height: 62px; border-block-end: 1px solid var(--border); }
.loading-ranking-row:last-child { border: 0; }
.loading-rank { width: 22px; height: 22px; border-radius: 7px; }
.loading-ranking-count { display: grid; justify-items: end; gap: 10px; }
.loading-timeline { padding: 4px 22px 20px; }
.loading-event { position: relative; display: flex; gap: 10px; min-height: 60px; padding-block-end: 14px; }
.loading-event:last-child { min-height: 0; padding-block-end: 0; }
.loading-event:not(:last-child)::before { content: ''; position: absolute; inset-inline-start: 14px; inset-block: 32px 0; width: 1px; background: var(--border); }
.loading-event-icon { flex: none; width: 30px; height: 30px; border-radius: 10px; }
.loading-event-meta { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
.loading-event-type { width: 75px; height: 9px; }
.loading-event .loading-row-copy { align-content: start; padding-block-start: 4px; }
@media (max-width: 700px) {
  .loading-metric-icon { grid-row: 1; width: 32px; height: 32px; border-radius: 11px; }
  .loading-metric-value { grid-column: 1 / -1; width: 55%; height: 30px; }
  .loading-metric-detail { width: 80%; }
  .loading-metric-footer > .loading-line:first-child { width: 65%; }
  .loading-chart { height: 235px; margin-inline: 17px; }
  .loading-priorities, .loading-timeline, .loading-ranking-head, .loading-ranking-row { padding-inline: 16px; }
}
</style>
