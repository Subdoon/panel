<script setup>
import { computed } from 'vue'
import AdminPagination from '../components/admins/AdminPagination.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseCard from '../components/base/BaseCard.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseSkeleton from '../components/base/BaseSkeleton.vue'
import SubSourceKeyDialog from '../components/subsource/SubSourceKeyDialog.vue'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { useSubSourceKeys } from '../composables/useSubSourceKeys.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { quotaWindows } from '../services/subSource.js'
import { formatSubSourceTime, subSourceInstant } from '../utils/subSourceTime.js'
import '../styles/posts.css'
import '../styles/management.css'
import '../styles/subsource.css'

const { state, can, page, reload, action, draft, errors, message, pending, dirty, open, close, submit } = useSubSourceKeys()
usePageLoading(() => state.loading)
const { leaveOpen, resolveLeave } = useDraftGuard(dirty, pending)
const number = new Intl.NumberFormat('fa-IR').format
const actions = computed(() => [
  { mode: 'edit', permission: 'update', label: 'ویرایش', icon: 'edit' },
  { mode: 'rotate', permission: 'update', label: 'تعویض کلید', icon: 'refresh-arrow-01' },
  { mode: 'remove', permission: 'remove', label: 'حذف', icon: 'trash' },
].filter(item => can(item.permission)))
function blocked(row) { return row.enabled && row.blocked_until && Date.parse(subSourceInstant(row.blocked_until)) > Date.now() }
</script>
<template>
  <BaseCard class="posts-library subsource-keys">
    <header class="posts-library-heading">
      <div class="posts-library-title">
        <span class="posts-library-emblem"><BaseIcon name="lock" /></span>
        <div>
          <h2>کلیدهای ساب‌سورس</h2><p v-if="state.meta">
            {{ number(state.meta.total) }} کلید ثبت‌شده
          </p>
        </div>
      </div>
      <div class="management-actions">
        <BaseRefreshButton
          v-if="can('list')"
          :loading="state.loading"
          @click="reload"
        />
        <BaseButton
          v-if="can('create')"
          @click="open('create')"
        >
          <BaseIcon name="add" />ثبت کلید
        </BaseButton>
      </div>
    </header>
    <p
      v-if="!can('list')"
      class="subsource-note"
    >
      با دسترسی فعلی می‌توانید کلید جدید ثبت کنید.
    </p>
    <div
      v-else-if="state.loading"
      class="subsource-rows"
      role="status"
      aria-label="در حال دریافت کلیدها"
    >
      <BaseSkeleton
        v-for="row in 4"
        :key="row"
        class="subsource-row-placeholder"
      />
    </div>
    <BaseErrorState
      v-else-if="state.error"
      :message="state.error"
      retryable
      @retry="reload"
    />
    <template v-else-if="state.data?.length">
      <div
        class="table-scroll"
        role="region"
        tabindex="0"
        aria-label="کلیدها و سهمیهٔ مصرف"
      >
        <table class="posts-table subsource-table">
          <thead>
            <tr>
              <th scope="col">
                کلید
              </th><th scope="col">
                وضعیت
              </th>
              <th
                v-for="window in quotaWindows"
                :key="window.seconds"
                scope="col"
              >
                سهمیه در {{ window.label }}
              </th>
              <th scope="col">
                آخرین خطا
              </th><th
                v-if="actions.length"
                scope="col"
              >
                عملیات
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in state.data"
              :key="row.id"
            >
              <th scope="row">
                <strong>{{ row.label }}</strong><bdi
                  class="subsource-mask"
                  dir="ltr"
                >{{ row.masked_key }}</bdi>
              </th>
              <td>
                <span
                  class="subsource-badge"
                  :class="{ 'is-enabled': row.enabled, 'is-blocked': blocked(row) }"
                >{{ !row.enabled ? 'غیرفعال' : blocked(row) ? 'مسدود' : 'فعال' }}</span>
                <small
                  v-if="row.blocked_until"
                  class="subsource-detail"
                >پایان مسدودی<br /><bdi>{{ formatSubSourceTime(row.blocked_until) }}</bdi></small>
              </td>
              <td
                v-for="{ seconds, label } in quotaWindows"
                :key="seconds"
              >
                <span>{{ number(row.usage[seconds].used) }} از {{ number(row.usage[seconds].limit) }}</span>
                <progress
                  v-if="row.usage[seconds].limit"
                  :aria-label="`مصرف در ${label}`"
                  :value="row.usage[seconds].used"
                  :max="row.usage[seconds].limit"
                />
                <small class="subsource-detail">{{ number(row.usage[seconds].remaining) }} باقی‌مانده</small>
              </td>
              <td>
                <bdi
                  v-if="row.last_error !== null"
                  dir="ltr"
                >HTTP {{ row.last_error }}</bdi><span v-else>ندارد</span>
              </td>
              <td v-if="actions.length">
                <div class="management-actions">
                  <button
                    v-for="item in actions"
                    :key="item.mode"
                    v-tooltip="item.label"
                    type="button"
                    class="management-icon-button"
                    :class="{ 'is-danger': item.mode === 'remove' }"
                    :aria-label="`${item.label} «${row.label}»`"
                    @click="open(item.mode, row)"
                  >
                    <BaseIcon :name="item.icon" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AdminPagination
        :meta="state.meta"
        label="صفحه‌بندی کلیدها"
        @page="page = $event"
      />
    </template>
    <BaseEmptyState
      v-else
      title="هنوز کلیدی ثبت نشده است"
      description="کلیدهای اتصال به ساب‌سورس و سهمیهٔ مصرف هر کلید اینجا نمایش داده می‌شوند."
      icon="lock-bulk"
    />
  </BaseCard>
  <SubSourceKeyDialog
    v-model="draft"
    :action="action"
    :errors="errors"
    :message="message"
    :pending="pending"
    :dirty="dirty"
    @close="close"
    @submit="submit"
  />
  <BaseConfirmDialog
    :open="leaveOpen"
    title="خروج از صفحه"
    description="تغییرات کلید هنوز ذخیره نشده‌اند. از صفحه خارج می‌شوید؟"
    confirm-label="خروج"
    @cancel="resolveLeave(false)"
    @confirm="resolveLeave(true)"
  />
</template>
