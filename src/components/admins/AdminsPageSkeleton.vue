<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import AdminMetricsSkeleton from './AdminMetricsSkeleton.vue'
import AdminsLoading from './AdminsLoading.vue'
import '../../styles/posts.css'
import '../../styles/admins.css'
defineProps({ stats: { type: Boolean, default: true } })
</script>
<template>
  <div
    class="admins-page"
    role="status"
    aria-busy="true"
    aria-label="دریافت فهرست مدیران"
  >
    <AdminMetricsSkeleton
      v-if="stats"
      class="admins-overview"
    /><BaseCard class="posts-library admins-library">
      <div class="posts-library-heading">
        <div class="posts-library-title">
          <BaseSkeleton style="width: 42px; height: 42px; border-radius: 12px" /><div><BaseSkeleton style="width: 130px; height: 16px" /><BaseSkeleton style="width: 160px; height: 10px; margin-top: 8px" /></div>
        </div><BaseSkeleton style="width: 38px; height: 38px" />
      </div><div class="posts-toolbar">
        <BaseSkeleton style="height: 44px; flex: 1; min-width: 0" /><BaseSkeleton style="height: 44px; width: 150px; max-width: 45%" />
      </div><div class="posts-results-bar">
        <BaseSkeleton style="width: 180px; height: 13px" />
      </div><AdminsLoading />
    </BaseCard>
  </div>
</template>
