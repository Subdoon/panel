<script setup>
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
</script>

<template>
  <BaseEmptyState
    title="صفحه پیدا نشد"
    description="نشانی واردشده وجود ندارد."
  >
    <RouterLink
      to="/admin/profile"
      class="primary-button"
    >
      رفتن به پروفایل
    </RouterLink>
  </BaseEmptyState>
</template>
