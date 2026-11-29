<script setup>
import { useRoute } from 'vue-router'
import BaseToastManager from './components/base/BaseToastManager.vue'
import BaseTooltipLayer from './components/base/BaseTooltipLayer.vue'
import BasePageSkeleton from './components/base/BasePageSkeleton.vue'
import LoadingIndicator from './components/base/LoadingIndicator.vue'
import UserPanelShell from './components/layout/UserPanelShell.vue'
import { pageLoading } from './services/pageLoading.js'

const route = useRoute()
const loading = pageLoading.active
</script>

<template>
  <LoadingIndicator :active="loading" />
  <template v-if="route.matched.length">
    <RouterView v-if="route.meta.layout === 'auth'" />
    <UserPanelShell v-else />
  </template>
  <div
    v-else
    class="app-bootstrap"
  >
    <BasePageSkeleton />
  </div>
  <BaseTooltipLayer />
  <BaseToastManager />
</template>

<style scoped>
.app-bootstrap { padding: 24px; max-width: 1200px; margin-inline: auto; }
</style>
