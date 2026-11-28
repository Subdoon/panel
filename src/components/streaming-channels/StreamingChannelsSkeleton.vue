<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import CatalogMetricsSkeleton from '../catalog/CatalogMetricsSkeleton.vue'
import StreamingChannelListSkeleton from './StreamingChannelListSkeleton.vue'
import '../../styles/posts.css'
import '../../styles/streaming-channels.css'
defineProps({ stats: { type: Boolean, default: true } })
</script>
<template>
  <div class="catalog-metrics channels-page">
    <div
      v-if="stats"
      class="namatic-dashboard"
    >
      <CatalogMetricsSkeleton />
    </div>
    <BaseCard class="posts-library">
      <div class="posts-library-heading">
        <BaseSkeleton style="width: 190px; height: 44px" /><BaseSkeleton style="width: 36px; height: 36px" />
      </div>
      <div class="channel-toolbar">
        <BaseSkeleton style="width: 100%; height: 44px" /><BaseSkeleton style="width: 180px; height: 44px" />
      </div>
      <div class="channel-list-caption">
        <BaseSkeleton style="width: 120px; height: 14px" />
      </div>
      <StreamingChannelListSkeleton />
    </BaseCard>
  </div>
</template>
