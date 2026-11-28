<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import CatalogMetricsSkeleton from '../catalog/CatalogMetricsSkeleton.vue'
import CastListSkeleton from './CastListSkeleton.vue'
import '../../styles/posts.css'
import '../../styles/casts.css'
defineProps({ stats: { type: Boolean, default: true } })
</script>
<template>
  <div class="catalog-metrics casts-page">
    <div
      v-if="stats"
      class="cast-stats"
    >
      <CatalogMetricsSkeleton />
    </div><BaseCard class="posts-library">
      <div class="posts-library-heading">
        <BaseSkeleton style="width: 170px; height: 44px" /><BaseSkeleton style="width: 44px; height: 44px" />
      </div><div class="cast-toolbar">
        <BaseSkeleton style="width: 100%; height: 44px" /><BaseSkeleton style="width: 120px; height: 44px" />
      </div><CastListSkeleton />
    </BaseCard>
  </div>
</template>
