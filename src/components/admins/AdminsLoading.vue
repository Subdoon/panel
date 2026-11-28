<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
</script>
<template>
  <div
    class="admins-loading"
    role="status"
    aria-busy="true"
    aria-label="دریافت فهرست مدیرها"
  >
    <div
      v-for="i in 6"
      :key="i"
      class="admins-loading-row"
    >
      <BaseSkeleton class="admin-avatar" /><div><BaseSkeleton style="height: 13px; width: 48%" /><BaseSkeleton style="height: 10px; width: 72%; margin-top: 12px" /></div><BaseSkeleton style="height: 25px; width: 66px" />
    </div>
  </div>
</template>
