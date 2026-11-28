<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import CatalogMetricsSkeleton from '../catalog/CatalogMetricsSkeleton.vue'
import LanguageListSkeleton from './LanguageListSkeleton.vue'
import '../../styles/posts.css'
import '../../styles/languages.css'
defineProps({ stats: { type: Boolean, default: true } })
</script>
<template>
  <div class="catalog-metrics languages-page">
    <div
      v-if="stats"
      class="namatic-dashboard"
    >
      <CatalogMetricsSkeleton />
    </div>
    <BaseCard class="posts-library">
      <div class="posts-library-heading">
        <BaseSkeleton style="width: 180px; height: 42px" /><BaseSkeleton style="width: 44px; height: 44px" />
      </div>
      <div class="language-toolbar">
        <BaseSkeleton style="width: 100%; height: 70px" /><BaseSkeleton style="width: 100%; height: 70px" />
      </div>
      <div class="language-list-caption">
        <BaseSkeleton style="width: 140px; height: 14px" /><BaseSkeleton style="width: 120px; height: 14px" />
      </div>
      <LanguageListSkeleton />
    </BaseCard>
  </div>
</template>
