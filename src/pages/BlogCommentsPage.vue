<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseCheckbox from '../components/base/BaseCheckbox.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import AdminPagination from '../components/admins/AdminPagination.vue'
import BlogCommentCard from '../components/blog/BlogCommentCard.vue'
import BlogCommentDialog from '../components/blog/BlogCommentDialog.vue'
import CommentsSkeleton from '../components/comments/CommentsSkeleton.vue'
import { useBlogComments } from '../composables/useBlogComments.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { blogCommentStatuses } from '../utils/blog.js'
import { blogCommentPageSizes, normalizeBlogCommentId } from '../utils/blogComments.js'
import { toPersianDigits as num } from '../utils/digits.js'
import '../styles/management.css'
import '../styles/posts.css'
import '../styles/comments.css'
import '../styles/blog-comments.css'

const { list, filters, can, load, change, reset } = useBlogComments(useRoute(), useRouter())
usePageLoading(() => list.loading)
const selected = ref(null), pending = ref(false), filtersExpanded = ref(Boolean(filters.parent_id || filters.unanswered))
const statuses = [{ value: '', label: 'همه دیدگاه‌ها' }, ...blogCommentStatuses]
const filtered = computed(() => Boolean(filters.status || filters.post_id || filters.parent_id || filters.unanswered))
watch(() => filters.parent_id, value => { if (value) filtersExpanded.value = true })
function open(item, action) {
  if (pending.value) return
  selected.value = { item, action: ['reply', 'details'].includes(action) ? action : 'moderate', status: blogCommentStatuses.some(option => option.value === action) ? action : '' }
}
onBeforeRouteLeave(() => !pending.value)
</script>
<template>
  <div class="comments-page blog-comments-page">
    <header class="comment-hero">
      <div><span class="comment-eyebrow"><BaseIcon name="messages" />گفت‌وگو با خوانندگان</span><h2>مدیریت دیدگاه‌های بلاگ</h2><p>دیدگاه‌های مقاله‌ها را بخوانید، بررسی کنید و همان‌جا پاسخ رسمی بدهید.</p></div>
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
          label="تازه‌سازی دیدگاه‌های بلاگ"
          @click="load"
        />
      </div>
      <div class="comment-toolbar">
        <BaseListingSearch
          :model-value="filters.post_id"
          label="شناسه مقاله"
          placeholder="همه مقاله‌ها"
          inputmode="numeric"
          input-dir="ltr"
          :normalize="normalizeBlogCommentId"
          :disabled="pending"
          @search="change({ post_id: $event })"
        />
        <button
          type="button"
          class="comment-filter-toggle"
          :class="{ 'is-active': filtersExpanded }"
          :aria-expanded="filtersExpanded"
          aria-controls="blog-comment-advanced-filters"
          :disabled="pending"
          @click="filtersExpanded = !filtersExpanded"
        >
          <BaseIcon name="filter" />فیلترهای بیشتر<span
            v-if="filters.parent_id || filters.unanswered"
            class="comment-filter-count"
          >{{ num(Number(Boolean(filters.parent_id)) + Number(filters.unanswered)) }}</span><BaseIcon :name="filtersExpanded ? 'arrow-up-01' : 'arrow-down-01'" />
        </button>
        <div
          v-show="filtersExpanded"
          id="blog-comment-advanced-filters"
          class="comment-advanced-filters"
        >
          <BaseListingSearch
            :model-value="filters.parent_id"
            label="شناسه دیدگاه والد"
            placeholder="همه گفتگوها"
            inputmode="numeric"
            input-dir="ltr"
            :normalize="normalizeBlogCommentId"
            :disabled="pending"
            @search="change({ parent_id: $event })"
          />
          <BaseCheckbox
            :model-value="filters.unanswered"
            :disabled="pending"
            @update:model-value="change({ unanswered: $event })"
          >
            فقط بدون پاسخ مستقیم مدیر
          </BaseCheckbox>
          <p class="comment-help">
            <BaseIcon name="info-circle" />برای دیدن گفتگوی یک مقاله یا پاسخ‌های یک دیدگاه، از پیوندهای روی کارت‌ها هم می‌توانید استفاده کنید.
          </p>
        </div>
      </div>
      <div
        v-if="filtered"
        class="comment-filter-summary"
      >
        <span>فیلترهای فعال</span>
        <button
          v-if="filters.status"
          type="button"
          :disabled="pending"
          aria-label="حذف فیلتر وضعیت"
          @click="change({ status: '' })"
        >
          {{ blogCommentStatuses.find(option => option.value === filters.status)?.label }}<BaseIcon name="close-circle" />
        </button>
        <button
          v-if="filters.post_id"
          type="button"
          :disabled="pending"
          aria-label="حذف فیلتر مقاله"
          @click="change({ post_id: '' })"
        >
          مقاله <bdi dir="ltr">#{{ filters.post_id }}</bdi><BaseIcon name="close-circle" />
        </button>
        <button
          v-if="filters.parent_id"
          type="button"
          :disabled="pending"
          aria-label="حذف فیلتر گفتگو"
          @click="change({ parent_id: '' })"
        >
          پاسخ‌های دیدگاه <bdi dir="ltr">#{{ filters.parent_id }}</bdi><BaseIcon name="close-circle" />
        </button>
        <button
          v-if="filters.unanswered"
          type="button"
          :disabled="pending"
          aria-label="حذف فیلتر بدون پاسخ"
          @click="change({ unanswered: false })"
        >
          بدون پاسخ مدیر<BaseIcon name="close-circle" />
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
      aria-label="فهرست دیدگاه‌های بلاگ"
      :aria-busy="list.loading"
    >
      <header class="comment-list-caption">
        <div>
          <h3>{{ filters.status === 'pending' ? 'در انتظار رسیدگی شما' : 'صندوق دیدگاه‌های بلاگ' }}<span v-if="list.meta && !list.loading">{{ num(list.meta.total) }}</span></h3><p role="status">
            {{ list.loading ? 'در حال دریافت دیدگاه‌ها…' : 'جدیدترین دیدگاه‌ها در ابتدا نمایش داده می‌شوند' }}
          </p>
        </div>
        <div class="comment-page-size">
          <label for="blog-comment-page-size">تعداد نمایش</label><BaseSelect
            id="blog-comment-page-size"
            :model-value="filters.per_page"
            :options="blogCommentPageSizes"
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
          :description="filtered ? 'فیلترها را تغییر دهید تا دیدگاه‌های بیشتری ببینید.' : 'دیدگاه‌های خوانندگان مقاله‌ها برای بررسی و پاسخ در این بخش نمایش داده می‌شوند.'"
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
          <BlogCommentCard
            v-for="item in list.data"
            :key="item.id"
            :item="item"
            :can="can"
            :disabled="pending"
            @action="open"
            @filter="change"
          />
        </div>
        <AdminPagination
          v-if="list.meta?.total"
          :meta="list.meta"
          :disabled="list.loading || pending"
          label="صفحه‌بندی دیدگاه‌های بلاگ"
          @page="change({ page: $event }, false)"
        />
      </template>
    </section>
    <p class="comment-public-note">
      <BaseIcon name="shield-tick" />با ثبت پاسخ رسمی، دیدگاه مورد پاسخ نیز تأیید می‌شود. پاسخ‌گویی تا سه سطح امکان‌پذیر است.
    </p>
    <BlogCommentDialog
      v-if="selected"
      :key="selected.item.id"
      :comment="selected.item"
      :initial-action="selected.action"
      :initial-status="selected.status"
      @close="selected = null"
      @changed="load"
      @busy="pending = $event"
    />
  </div>
</template>
