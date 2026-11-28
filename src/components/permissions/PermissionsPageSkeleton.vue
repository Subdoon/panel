<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import PermissionsStats from './PermissionsStats.vue'
import PermissionsListSkeleton from './PermissionsListSkeleton.vue'
import '../../styles/posts.css'
import '../../styles/permissions.css'
defineProps({ stats: { type: Boolean, default: true } })
</script>

<template>
  <div class="permissions-page">
    <PermissionsStats
      v-if="stats"
      loading
    />
    <BaseCard class="posts-library permission-library">
      <div class="posts-library-heading">
        <BaseSkeleton style="width: 180px; height: 42px" /><BaseSkeleton style="width: 40px; height: 40px; border-radius: 12px" />
      </div>
      <div class="permission-intro">
        <BaseSkeleton style="width: 70%; height: 16px" />
      </div>
      <div class="permission-toolbar">
        <BaseSkeleton style="flex: 1; height: 65px" /><BaseSkeleton style="width: 100px; height: 65px" />
      </div>
      <div class="permission-local-controls">
        <BaseSkeleton style="width: 100%; height: 65px" />
      </div>
      <div class="posts-results-bar">
        <BaseSkeleton style="width: 200px; height: 16px" />
      </div>
      <PermissionsListSkeleton />
    </BaseCard>
  </div>
</template>
