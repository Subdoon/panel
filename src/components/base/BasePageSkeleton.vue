<script setup>
import BaseSkeleton from './BaseSkeleton.vue'

defineProps({
  layout: { type: String, default: 'list', validator: value => ['list', 'form', 'details'].includes(value) },
})
</script>

<template>
  <div
    class="page-data-skeleton"
    :class="`page-data-skeleton--${layout}`"
    role="status"
    aria-label="در حال دریافت اطلاعات صفحه"
    aria-busy="true"
  >
    <span class="sr-only">در حال دریافت اطلاعات صفحه…</span>
    <section class="page-data-skeleton__panel">
      <div class="page-data-skeleton__heading">
        <BaseSkeleton class="page-data-skeleton__title" />
        <BaseSkeleton class="page-data-skeleton__action" />
      </div>
      <div
        v-if="layout === 'list'"
        class="page-data-skeleton__rows"
      >
        <BaseSkeleton
          v-for="row in 6"
          :key="row"
          class="page-data-skeleton__row"
        />
      </div>
      <div
        v-else
        class="page-data-skeleton__fields"
      >
        <div
          v-for="field in 6"
          :key="field"
          class="page-data-skeleton__field"
        >
          <BaseSkeleton class="page-data-skeleton__label" />
          <BaseSkeleton class="page-data-skeleton__value" />
        </div>
      </div>
    </section>
    <section
      v-if="layout !== 'list'"
      class="page-data-skeleton__panel page-data-skeleton__side"
    >
      <BaseSkeleton class="page-data-skeleton__title" />
      <BaseSkeleton
        v-for="row in 4"
        :key="row"
        class="page-data-skeleton__value"
      />
    </section>
  </div>
</template>

<style scoped>
.page-data-skeleton { display: grid; gap: 20px; min-width: 0; width: 100%; }
.page-data-skeleton--form, .page-data-skeleton--details { grid-template-columns: minmax(0, 1fr) 280px; align-items: start; }
.page-data-skeleton__panel { display: grid; gap: 24px; min-width: 0; padding: 24px; border: 1px solid var(--border); border-radius: 20px; background: var(--surface); }
.page-data-skeleton__heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.page-data-skeleton__title { width: 160px; max-width: 55%; height: 22px; }
.page-data-skeleton__action { width: 90px; height: 38px; }
.page-data-skeleton__rows { display: grid; gap: 12px; }
.page-data-skeleton__row { height: 64px; }
.page-data-skeleton__fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 20px; }
.page-data-skeleton__field { display: grid; gap: 12px; }
.page-data-skeleton__label { width: 90px; max-width: 60%; height: 12px; }
.page-data-skeleton__value { height: 48px; }
@media (max-width: 1100px) { .page-data-skeleton--form, .page-data-skeleton--details { grid-template-columns: 1fr; } }
@media (max-width: 600px) { .page-data-skeleton__panel { padding: 18px; } .page-data-skeleton__fields { grid-template-columns: 1fr; } .page-data-skeleton__row { height: 150px; } }
</style>
