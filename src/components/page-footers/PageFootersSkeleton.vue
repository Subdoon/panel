<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
import BaseCard from '../base/BaseCard.vue'
defineProps({ region: Boolean })
import '../../styles/page-footers.css'
</script>
<template>
  <div
    class="footer-list-skeleton"
    aria-hidden="true"
  >
    <template v-if="!region">
      <div class="footer-metrics-skeleton">
        <BaseSkeleton
          v-for="n in 4"
          :key="n"
          style="height: 162px"
        />
      </div>
      <BaseCard class="footer-skeleton-toolbar">
        <BaseSkeleton style="width: 220px; height: 22px" /><BaseSkeleton style="height: 48px; margin-top: 28px" /><BaseSkeleton style="height: 48px; margin-top: 20px" />
      </BaseCard>
    </template>
    <div class="footer-skeleton-rows">
      <div
        v-for="n in 5"
        :key="n"
      >
        <BaseSkeleton style="width: 30%; height: 18px" /><BaseSkeleton style="width: 26%; height: 30px" /><BaseSkeleton style="width: 15%; height: 28px" /><BaseSkeleton style="width: 14%; height: 30px" />
      </div>
    </div>
  </div>
</template>
