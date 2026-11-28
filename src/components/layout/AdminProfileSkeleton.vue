<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
</script>

<template>
  <div
    class="profile-page profile-page-skeleton"
    role="status"
    aria-busy="true"
    aria-label="در حال بارگذاری پروفایل مدیر"
  >
    <BaseCard class="profile-hero profile-hero--loading">
      <BaseSkeleton class="profile-avatar-skeleton" />
      <div class="profile-hero-copy">
        <BaseSkeleton class="profile-name-skeleton" /><BaseSkeleton class="profile-phone-skeleton" />
      </div>
    </BaseCard>
    <div class="profile-summary-grid profile-summary-grid--loading">
      <BaseCard
        v-for="item in 2"
        :key="item"
        class="profile-summary-card"
      >
        <BaseSkeleton class="profile-summary-icon-skeleton" />
        <div><BaseSkeleton class="profile-summary-label-skeleton" /><BaseSkeleton class="profile-summary-value-skeleton" /></div>
      </BaseCard>
    </div>
    <div class="profile-grid">
      <BaseCard class="profile-details-card">
        <BaseSkeleton class="profile-section-heading-skeleton" />
        <BaseSkeleton
          v-for="item in 4"
          :key="item"
          class="profile-row-skeleton"
        />
      </BaseCard>
      <div class="profile-access-column">
        <BaseCard class="profile-access-card">
          <BaseSkeleton class="profile-section-heading-skeleton" /><BaseSkeleton class="profile-access-content-skeleton" />
        </BaseCard>
      </div>
    </div>
  </div>
</template>

<style scoped>
.profile-summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (max-width: 600px) { .profile-summary-grid { grid-template-columns: 1fr; } }
</style>
