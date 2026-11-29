<script setup>
import { watch } from 'vue'
import BaseCard from '../components/base/BaseCard.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseSkeleton from '../components/base/BaseSkeleton.vue'
import { useAdminRegion } from '../composables/useAdminRegion.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { syncMeta } from '../config/subSource.js'
import { adminPermissions } from '../services/adminSession.js'
import { fetchSync } from '../services/subSource.js'
import { canAccess } from '../utils/permissions.js'
import { formatSubSourceTime } from '../utils/subSourceTime.js'
import '../styles/posts.css'
import '../styles/subsource.css'

const allowed = () => canAccess(adminPermissions.value, syncMeta.requiredPermission)
const { state, load } = useAdminRegion(fetchSync, allowed)
usePageLoading(() => state.loading)
watch(allowed, load, { immediate: true })
const number = new Intl.NumberFormat('fa-IR').format
const metrics = [
  { field: 'pending', title: 'کارهای معوق', icon: 'task' },
  { field: 'failed', title: 'کارهای دارای خطا', icon: 'info-circle' },
  { field: 'awaiting_evidence', title: 'فایل‌های در انتظار تشخیص قسمت', icon: 'document-text' },
  { field: 'blocked_keys', title: 'کلیدهای مسدود', icon: 'lock' },
]
const times = [
  { field: 'recent_success', title: 'آخرین پایش موفق زیرنویس‌ها' },
  { field: 'last_reconciliation', title: 'آخرین تطبیق با آرشیو' },
  { field: 'coverage_gap', title: 'آخرین وقفه در پوشش زیرنویس‌ها' },
  { field: 'oldest_due', title: 'قدیمی‌ترین موعد در صف' },
]
</script>
<template>
  <BaseCard class="posts-library">
    <header class="posts-library-heading">
      <div class="posts-library-title">
        <span class="posts-library-emblem"><BaseIcon name="refresh-arrow-01" /></span>
        <div><h2>همگام‌سازی ساب‌سورس</h2><p>وضعیت صف و آخرین زمان‌های ثبت‌شده به وقت تهران</p></div>
      </div>
      <BaseRefreshButton
        label="به‌روزرسانی وضعیت همگام‌سازی"
        :loading="state.loading"
        @click="load"
      />
    </header>
    <BaseErrorState
      v-if="state.error"
      :message="state.error"
      retryable
      @retry="load"
    />
    <div
      v-else
      class="subsource-sync"
      :aria-busy="state.loading"
    >
      <div class="subsource-metrics">
        <div
          v-for="item in metrics"
          :key="item.field"
          class="posts-metric base-card"
        >
          <span class="posts-metric-icon"><BaseIcon :name="item.icon" /></span>
          <div class="posts-metric-copy">
            <span>{{ item.title }}</span>
            <BaseSkeleton
              v-if="state.loading"
              class="subsource-number-placeholder"
            />
            <strong v-else-if="state.data">{{ number(state.data[item.field]) }}</strong>
          </div>
        </div>
      </div>
      <dl class="subsource-times">
        <div
          v-for="item in times"
          :key="item.field"
        >
          <dt>{{ item.title }}</dt>
          <dd>
            <BaseSkeleton
              v-if="state.loading"
              class="subsource-date-placeholder"
            /><bdi v-else-if="state.data">{{ formatSubSourceTime(state.data[item.field]) }}</bdi>
          </dd>
        </div>
      </dl>
    </div>
  </BaseCard>
</template>
