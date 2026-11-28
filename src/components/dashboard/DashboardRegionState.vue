<script setup>
import DashboardRegionSkeleton from './DashboardRegionSkeleton.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
defineProps({ region: { type: Object, required: true }, label: { type: String, required: true }, variant: { type: String, required: true } })
defineEmits(['retry'])
</script>

<template>
  <DashboardRegionSkeleton
    v-if="region.loading"
    class="dashboard-region-loading"
    :variant="variant"
    :label="label"
  />
  <BaseErrorState
    v-else-if="region.error"
    :message="region.error"
    :retryable="region.status !== 403"
    @retry="$emit('retry')"
  />
  <slot v-else />
</template>
