<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseIcon from '../base/BaseIcon.vue'
defineProps({ metric: { type: Object, required: true } })
</script>
<template>
  <BaseCard
    class="metric-card"
    :style="{ '--metric-accent': metric.accent }"
  >
    <BaseIcon
      :name="metric.icon"
      class="metric-decoration"
    />
    <div class="metric-card-head">
      <div class="metric-copy">
        <h2>{{ metric.title }}</h2>
        <strong
          v-if="!metric.wideValue"
          class="metric-value"
        >
          {{ metric.value }}<small
            v-if="metric.unit"
            class="metric-unit"
          >{{ metric.unit }}</small>
        </strong>
      </div>
      <span class="metric-icon-wrap">
        <BaseIcon
          :name="metric.icon"
          class="metric-icon"
        />
      </span>
    </div>
    <strong
      v-if="metric.wideValue"
      class="metric-value metric-value--wide"
    ><bdi>{{ metric.value }}</bdi><small
      v-if="metric.unit"
      class="metric-unit"
    >{{ metric.unit }}</small></strong>
    <slot name="detail" />
    <slot name="footer">
      <div class="metric-bottom">
        <span>{{ metric.caption ?? '۳۰ روز گذشته' }}</span>
        <span
          v-if="metric.change != null"
          class="metric-change"
          :class="metric.positive === null ? 'is-neutral' : metric.positive ? 'is-positive' : 'is-negative'"
        >
          <BaseIcon
            v-if="metric.positive !== null"
            :name="metric.positive ? 'arrow-up-01' : 'arrow-down-01'"
          />
          <span>{{ metric.change }}</span>
          <span
            v-if="metric.positive !== null"
            class="sr-only"
          >{{ metric.positive ? 'افزایش' : 'کاهش' }}</span>
          <span
            v-else
            class="sr-only"
          >بدون تغییر</span>
        </span>
      </div>
    </slot>
  </BaseCard>
</template>

<style scoped>
.metric-unit { margin-inline-start: 6px; color: var(--muted); font-size: 11px; font-weight: 500; }
.metric-value--wide { font-size: clamp(16px, 1.5vw, 18px); margin-block: 8px; }
.metric-value--wide .metric-unit { display: block; margin-inline-start: 0; margin-block-start: 4px; }
</style>
