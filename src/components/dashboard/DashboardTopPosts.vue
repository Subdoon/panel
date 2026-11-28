<script setup>
import { computed } from 'vue'
import BaseCard from '../base/BaseCard.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import AdminPagination from '../admins/AdminPagination.vue'
import DashboardRegionState from './DashboardRegionState.vue'
import { dashboardRatio, formatDashboardNumber, postTypeLabels } from '../../utils/dashboard.js'

const props = defineProps({ region: { type: Object, required: true } })
defineEmits(['page', 'retry'])
const highest = computed(() => props.region.data?.[0]?.downloads || 0)
</script>

<template>
  <BaseCard>
    <div class="card-heading">
      <h2>عناوین پردانلود</h2>
    </div>
    <DashboardRegionState
      :region="region"
      label="عناوین پردانلود"
      variant="ranking"
      @retry="$emit('retry')"
    >
      <BaseEmptyState
        v-if="!region.data?.length"
        compact
        heading-tag="h3"
        icon="gallery"
        title="دانلودی ثبت نشده"
        description="برای این بازه و زبان، عنوانی در رتبه‌بندی وجود ندارد."
      />
      <div
        v-else
        class="table-scroll"
        role="region"
        aria-label="رتبه‌بندی دانلود زیرنویس"
        tabindex="0"
      >
        <table class="dashboard-ranking-table">
          <caption class="sr-only">
            رتبه‌بندی عناوین بر اساس دانلود زیرنویس
          </caption>
          <colgroup><col class="dashboard-rank-column" /><col /><col class="dashboard-count-column" /></colgroup>
          <thead>
            <tr>
              <th scope="col">
                رتبه
              </th><th scope="col">
                عنوان
              </th><th scope="col">
                دانلود
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(post, index) in region.data"
              :key="post.id"
            >
              <td>
                <span
                  class="dashboard-rank"
                  :class="{ 'is-leading': region.meta.from + index <= 3 }"
                >{{ formatDashboardNumber(region.meta.from + index) }}</span>
              </td>
              <th
                scope="row"
                class="dashboard-post-title"
              >
                <strong><bdi>{{ post.title_fa || post.title }}</bdi></strong><small>{{ postTypeLabels[post.post_type] }}</small>
              </th>
              <td class="dashboard-post-count">
                <strong>{{ formatDashboardNumber(post.downloads) }}</strong>
                <div
                  class="dashboard-progress"
                  aria-hidden="true"
                >
                  <i :style="{ width: dashboardRatio(post.downloads, highest) + '%' }" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AdminPagination
        v-if="region.meta?.last_page > 1"
        :meta="region.meta"
        label="صفحه‌بندی عناوین پردانلود"
        @page="$emit('page', $event)"
      />
    </DashboardRegionState>
  </BaseCard>
</template>
