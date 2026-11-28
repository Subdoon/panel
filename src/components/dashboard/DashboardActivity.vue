<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseIcon from '../base/BaseIcon.vue'
import AdminPagination from '../admins/AdminPagination.vue'
import DashboardRegionState from './DashboardRegionState.vue'
import { eventLabels, formatDashboardNumber, languageLabels } from '../../utils/dashboard.js'
import { formatApiDateTime } from '../../utils/dates.js'

defineProps({ region: { type: Object, required: true } })
defineEmits(['page', 'retry'])
</script>

<template>
  <BaseCard>
    <div class="card-heading">
      <div>
        <h2>آخرین فعالیت‌های زیرنویس</h2><p class="dashboard-card-note">
          زمان رویدادها به وقت تهران
        </p>
      </div>
    </div>
    <DashboardRegionState
      :region="region"
      label="فعالیت‌های اخیر"
      variant="activity"
      @retry="$emit('retry')"
    >
      <BaseEmptyState
        v-if="!region.data?.length"
        compact
        heading-tag="h3"
        icon="timer-bulk"
        title="فعالیتی ثبت نشده"
        description="در بازهٔ انتخاب‌شده برای این زبان رویدادی وجود ندارد."
      />
      <ol
        v-else
        class="dashboard-activity-timeline"
      >
        <li
          v-for="event in region.data"
          :key="event.event_id"
        >
          <span class="dashboard-activity-icon"><BaseIcon :name="eventLabels[event.type].icon" /></span>
          <div class="dashboard-activity-copy">
            <div class="dashboard-activity-meta">
              <span>{{ eventLabels[event.type].label }} زیرنویس {{ languageLabels[event.language] }}</span>
              <time :datetime="event.occurred_at"><bdi>{{ formatApiDateTime(event.occurred_at) }}</bdi></time>
            </div>
            <strong><bdi>{{ event.title_fa || event.title }}</bdi></strong>
            <small v-if="event.season_number != null">فصل {{ formatDashboardNumber(event.season_number) }} </small>
            <small v-if="event.episode_number != null">قسمت {{ formatDashboardNumber(event.episode_number) }}</small>
          </div>
        </li>
      </ol>
      <AdminPagination
        v-if="region.meta?.last_page > 1"
        :meta="region.meta"
        label="صفحه‌بندی فعالیت‌های اخیر"
        @page="$emit('page', $event)"
      />
    </DashboardRegionState>
  </BaseCard>
</template>
