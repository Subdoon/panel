<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import AdminPagination from '../components/admins/AdminPagination.vue'
import CommentCard from '../components/comments/CommentCard.vue'
import CommentReplyDialog from '../components/comments/CommentReplyDialog.vue'
import CommentActionDialog from '../components/comments/CommentActionDialog.vue'
import CommentsSkeleton from '../components/comments/CommentsSkeleton.vue'
import { useComments } from '../composables/useComments.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { commentId, commentNumber as number, commentStatuses, commentPageSizes } from '../utils/comments.js'
import '../styles/management.css'
import '../styles/posts.css'
import '../styles/comments.css'

const { list, filters, target, pending, allowed, returnQuery, load, change, reset, requestAction, cancel, confirm } = useComments(useRoute(), useRouter())
usePageLoading(() => list.loading)
const replyDialog = ref(null)
const filtersExpanded = ref(Boolean(filters.post_id || filters.user_id))
watch(() => [filters.post_id, filters.user_id], values => { if (values.some(Boolean)) filtersExpanded.value = true })
const filtered = computed(() => Boolean(filters.q || filters.status || filters.post_id || filters.user_id))
const statuses = [{ value: '', label: 'همه دیدگاه‌ها' }, ...commentStatuses]
function normalizeId(value) { if (!value) return ''; const id = commentId(value); if (!id) throw new Error('شناسه باید عدد صحیح مثبت باشد.'); return id }
</script>

<template>
  <div class="comments-page">
    <header class="comment-hero">
      <div>
        <h2>دیدگاه‌های فیلم و سریال</h2>
        <p>دیدگاه‌های مخاطبان را بررسی کنید و در همان گفت‌وگو پاسخ بدهید.</p>
      </div>
      <div
        class="comment-hero-mark"
        aria-hidden="true"
      >
        <BaseIcon name="messages" /><span><BaseIcon name="shield-tick" /></span>
      </div>
    </header>

    <BaseCard class="comments-library">
      <div class="comment-library-heading">
        <nav
          class="comment-status-tabs"
          aria-label="فیلتر وضعیت دیدگاه‌ها"
        >
          <button
            v-for="option in statuses"
            :key="option.value"
            type="button"
            :class="{ 'is-active': filters.status === option.value }"
            :aria-pressed="filters.status === option.value"
            :disabled="pending"
            @click="change({ status: option.value })"
          >
            <span
              v-if="option.value"
              class="comment-tab-dot"
              :class="`is-${option.value}`"
            />{{ option.label }}
          </button>
        </nav>
        <BaseRefreshButton
          :loading="list.loading"
          :disabled="pending"
          label="تازه‌سازی دیدگاه‌ها"
          @click="load"
        />
      </div>
      <div class="comment-toolbar">
        <BaseListingSearch
          :model-value="filters.q"
          label="جست‌وجوی دیدگاه"
          hide-label
          placeholder="جست‌وجو در متن، نام اثر یا نویسنده…"
          :maxlength="255"
          :disabled="pending"
          @search="change({ q: $event })"
        />
        <button
          type="button"
          class="comment-filter-toggle"
          :class="{ 'is-active': filtersExpanded }"
          :aria-expanded="filtersExpanded"
          aria-controls="comment-advanced-filters"
          :disabled="pending"
          @click="filtersExpanded = !filtersExpanded"
        >
          <BaseIcon name="filter" />فیلترهای بیشتر<span
            v-if="filters.post_id || filters.user_id"
            class="comment-filter-count"
          >{{ number(Number(Boolean(filters.post_id)) + Number(Boolean(filters.user_id))) }}</span><BaseIcon :name="filtersExpanded ? 'arrow-up-01' : 'arrow-down-01'" />
        </button>
        <div
          v-show="filtersExpanded"
          id="comment-advanced-filters"
          class="comment-advanced-filters"
        >
          <BaseListingSearch
            :model-value="filters.post_id"
            label="شناسه فیلم یا سریال"
            placeholder="همه آثار"
            inputmode="numeric"
            input-dir="ltr"
            :normalize="normalizeId"
            :disabled="pending"
            @search="change({ post_id: $event })"
          />
          <BaseListingSearch
            :model-value="filters.user_id"
            label="شناسه کاربر"
            placeholder="همه کاربران"
            inputmode="numeric"
            input-dir="ltr"
            :normalize="normalizeId"
            :disabled="pending"
            @search="change({ user_id: $event })"
          />
          <p class="comment-help">
            <BaseIcon name="info-circle" />برای پیدا کردن سریع‌تر، از نام اثر یا نویسنده در جست‌وجو استفاده کنید.
          </p>
        </div>
      </div>
      <div
        v-if="filtered"
        class="comment-filter-summary"
      >
        <span>فیلترهای فعال</span>
        <button
          v-if="filters.q"
          type="button"
          :disabled="pending"
          :aria-label="`حذف جست‌وجوی ${filters.q}`"
          @click="change({ q: '' })"
        >
          {{ filters.q }}<BaseIcon name="close-circle" />
        </button>
        <button
          v-if="filters.status"
          type="button"
          :disabled="pending"
          aria-label="حذف فیلتر وضعیت"
          @click="change({ status: '' })"
        >
          {{ commentStatuses.find(option => option.value === filters.status)?.label }}<BaseIcon name="close-circle" />
        </button>
        <button
          v-if="filters.post_id"
          type="button"
          :disabled="pending"
          aria-label="حذف فیلتر اثر"
          @click="change({ post_id: '' })"
        >
          اثر <bdi dir="ltr">#{{ filters.post_id }}</bdi><BaseIcon name="close-circle" />
        </button>
        <button
          v-if="filters.user_id"
          type="button"
          :disabled="pending"
          aria-label="حذف فیلتر کاربر"
          @click="change({ user_id: '' })"
        >
          کاربر <bdi dir="ltr">#{{ filters.user_id }}</bdi><BaseIcon name="close-circle" />
        </button>
        <button
          type="button"
          class="comment-filter-reset"
          :disabled="pending"
          @click="reset"
        >
          پاک کردن همه
        </button>
      </div>
    </BaseCard>

    <section
      class="comment-results"
      aria-label="فهرست دیدگاه‌ها"
      :aria-busy="list.loading"
    >
      <header class="comment-list-caption">
        <div>
          <h3>{{ filters.status === 'pending' ? 'در انتظار رسیدگی شما' : 'صندوق دیدگاه‌ها' }}<span v-if="list.meta && !list.loading">{{ number(list.meta.total) }}</span></h3><p role="status">
            {{ list.loading ? 'در حال دریافت دیدگاه‌ها…' : 'جدیدترین دیدگاه‌ها در ابتدا نمایش داده می‌شوند' }}
          </p>
        </div>
        <div class="comment-page-size">
          <label for="comment-page-size">تعداد نمایش</label><BaseSelect
            id="comment-page-size"
            :model-value="filters.per_page"
            :options="commentPageSizes"
            :disabled="pending"
            @update:model-value="change({ per_page: $event })"
          />
        </div>
      </header>
      <CommentsSkeleton
        v-if="list.loading"
        region
      />
      <BaseCard
        v-else-if="list.error || !list.data?.length"
        class="comment-result-state"
      >
        <BaseErrorState
          v-if="list.error"
          :message="list.error"
          :retryable="list.status !== 403"
          @retry="load"
        />
        <BaseEmptyState
          v-else
          icon="messages"
          :filtered="filtered"
          :title="filtered ? 'دیدگاهی با این شرایط پیدا نشد' : 'هنوز دیدگاهی ثبت نشده است'"
          :description="filtered ? 'عبارت جست‌وجو یا فیلترها را تغییر دهید تا دیدگاه‌های بیشتری ببینید.' : 'دیدگاه‌های فیلم‌ها و سریال‌ها برای بررسی و پاسخ در این بخش نمایش داده می‌شوند.'"
        >
          <BaseButton
            v-if="filtered"
            variant="secondary"
            @click="reset"
          >
            نمایش همه دیدگاه‌ها
          </BaseButton>
        </BaseEmptyState>
      </BaseCard>
      <template v-else>
        <div class="comment-list">
          <CommentCard
            v-for="item in list.data"
            :key="item.id"
            :item="item"
            :allowed="allowed"
            :query="returnQuery"
            :disabled="pending"
            @action="requestAction"
            @filter="change"
            @reply="replyDialog?.open($event)"
          />
        </div>
        <AdminPagination
          v-if="list.meta?.total"
          :meta="list.meta"
          :disabled="list.loading || pending"
          label="صفحه‌بندی دیدگاه‌ها"
          @page="change({ page: $event }, false)"
        />
      </template>
    </section>
    <p class="comment-public-note">
      <BaseIcon name="shield-tick" />فقط دیدگاه‌های تأییدشده برای کاربران نمایش داده می‌شوند.
    </p>
    <BaseCreateFab
      v-if="allowed('create')"
      label="ثبت دیدگاه مدیر"
      :to="{ name: 'comment-create', query: returnQuery }"
    />
    <CommentReplyDialog
      ref="replyDialog"
      @sent="load"
    />
    <CommentActionDialog
      :target="target"
      :pending="pending"
      @cancel="cancel"
      @confirm="confirm"
    />
  </div>
</template>
