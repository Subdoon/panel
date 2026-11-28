<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import CatalogMetricsSkeleton from '../catalog/CatalogMetricsSkeleton.vue'
import GenreListSkeleton from './GenreListSkeleton.vue'
import '../../styles/posts.css'
import '../../styles/genres.css'
defineProps({ stats: { type: Boolean, default: true } })
</script>
<template>
  <div class="catalog-metrics genres-page">
    <div
      v-if="stats"
      class="namatic-dashboard"
    >
      <CatalogMetricsSkeleton />
    </div><BaseCard class="posts-library">
      <div class="posts-library-heading">
        <BaseSkeleton style="width: 170px; height: 44px" /><BaseSkeleton style="width: 44px; height: 44px" />
      </div><div class="genre-toolbar">
        <BaseSkeleton style="width: 100%; height: 44px" /><BaseSkeleton style="width: 120px; height: 44px" />
      </div><GenreListSkeleton />
    </BaseCard>
  </div>
</template>
