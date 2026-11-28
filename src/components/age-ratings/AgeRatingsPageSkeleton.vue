<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import CatalogMetricsSkeleton from '../catalog/CatalogMetricsSkeleton.vue'
import AgeRatingListSkeleton from './AgeRatingListSkeleton.vue'
import '../../styles/posts.css'
import '../../styles/age-ratings.css'
defineProps({ stats: { type: Boolean, default: true } })
</script>
<template>
  <div class="catalog-metrics age-ratings-page">
    <div
      v-if="stats"
      class="namatic-dashboard"
    >
      <CatalogMetricsSkeleton />
    </div><BaseCard class="posts-library">
      <div class="posts-library-heading">
        <BaseSkeleton style="width: 170px; height: 44px" /><BaseSkeleton style="width: 44px; height: 44px" />
      </div><div class="age-rating-toolbar">
        <BaseSkeleton style="width: 100%; height: 44px" /><BaseSkeleton style="width: 120px; height: 44px" />
      </div><AgeRatingListSkeleton />
    </BaseCard>
  </div>
</template>
