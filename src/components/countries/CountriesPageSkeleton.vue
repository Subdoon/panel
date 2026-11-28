<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import CatalogMetricsSkeleton from '../catalog/CatalogMetricsSkeleton.vue'
import CountryListSkeleton from './CountryListSkeleton.vue'
import '../../styles/posts.css'
import '../../styles/countries.css'
defineProps({ stats: { type: Boolean, default: true } })
</script>
<template>
  <div class="catalog-metrics countries-page">
    <div
      v-if="stats"
      class="namatic-dashboard country-stats"
    >
      <CatalogMetricsSkeleton />
    </div>
    <BaseCard class="posts-library">
      <div class="posts-library-heading">
        <BaseSkeleton style="width: 190px; height: 44px" /><BaseSkeleton style="width: 44px; height: 44px" />
      </div>
      <div class="country-toolbar">
        <BaseSkeleton style="width: 100%; height: 65px" /><BaseSkeleton style="width: 115px; height: 65px" />
      </div>
      <div class="country-list-controls">
        <BaseSkeleton style="width: 100px; height: 15px" /><BaseSkeleton style="width: 220px; height: 36px" />
      </div>
      <CountryListSkeleton />
    </BaseCard>
  </div>
</template>
