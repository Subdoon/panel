<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseSkeleton from '../components/base/BaseSkeleton.vue'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import DashboardMetricCard from '../components/dashboard/DashboardMetricCard.vue'
import DashboardRegionSkeleton from '../components/dashboard/DashboardRegionSkeleton.vue'
import PostImdbCreateDialog from '../components/posts/PostImdbCreateDialog.vue'
import PostVisual from '../components/posts/PostVisual.vue'
import PostStatusBadge from '../components/posts/PostStatusBadge.vue'
import PostsFilters from '../components/posts/PostsFilters.vue'
import PostDetailsDialog from '../components/posts/PostDetailsDialog.vue'
import { usePosts } from '../composables/usePosts.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { formatApiDateTime } from '../utils/dates.js'
import { postNumber, postYear, postTitle, postTypeLabel, postTypes, postStatuses, postSortLabel } from '../utils/posts.js'
import { paginationItems } from '../utils/pagination.js'
import '../styles/posts.css'
import '../styles/management.css'

const router = useRouter()
const { list, stats, filters, queryError, chips, can, apply, reset, sortBy, changePage, removeChip, refresh, load } = usePosts(useRoute(), router)
usePageLoading(() => list.loading || stats.loading)
const view = ref('list'), selectedPost = ref(null), imdbDialogOpen = ref(false)
const canManage = computed(() => can('show'))
const typeTabs = [{ value: '', label: 'همه پست‌ها', icon: 'category' }, ...postTypes]
const statusOptions = [{ value: '', label: 'همه وضعیت‌ها' }, ...postStatuses]
const pageItems = computed(() => list.meta ? paginationItems(list.meta.current_page, list.meta.last_page) : [])
const metrics = computed(() => stats.data ? [
  { key: 'total_records', title: 'کل آرشیو', caption: 'فیلم، سریال و مینی‌سریال', icon: 'box-bulk', accent: 'var(--primary)' },
  { key: 'current_month_records', title: 'پست‌های این ماه', caption: 'ماه میلادی جاری · تغییر نسبت به ماه قبل', icon: 'calendar-bulk', accent: 'var(--success)', change: `${postNumber(Math.abs(stats.data.current_month_growth_percent))}٪`, positive: stats.data.current_month_growth_percent === 0 ? null : stats.data.current_month_growth_percent > 0 },
  { key: 'previous_month_records', title: 'پست‌های ماه گذشته', caption: 'ماه میلادی گذشته', icon: 'clock-bulk', accent: 'var(--warning)' },
].map(metric => ({ ...metric, value: postNumber(stats.data[metric.key]), unit: 'پست' })) : [])
const createActions = computed(() => [
  ...(can('createFromImdb') ? [{ key: 'imdb', label: 'افزودن از IMDb', icon: 'document-download' }] : []),
  ...(can('create') ? [{ key: 'manual', label: 'افزودن دستی', icon: 'edit' }] : []),
])
const columns = [
  { key: 'title', label: 'عنوان محتوا' },
  { key: 'release_year', label: 'نوع و سال', sortLabel: 'سال انتشار' },
  { key: 'imdb_rate', label: 'امتیاز IMDb' },
  { key: 'status', label: 'وضعیت' },
  { key: 'updated_at', label: 'آخرین ویرایش' },
]
function createPost(action) { if (action === 'imdb' && can('createFromImdb')) imdbDialogOpen.value = true; else if (action === 'manual' && can('create')) router.push({ name: 'post-create' }) }
function imported() { refresh() }
function columnOrder(key) { return filters.value.sort === key ? (filters.value.direction === 'asc' ? 'ascending' : 'descending') : 'none' }
function columnSortLabel(column) { return `مرتب‌سازی بر اساس ${column.sortLabel || column.label}، ${filters.value.sort === column.key && filters.value.direction === 'asc' ? 'نزولی' : 'صعودی'}` }
function setFilter(key, value) { apply({ ...filters.value, [key]: value }) }
function showPost(post) { if (can('show')) selectedPost.value = post.id }
const dateLabel = value => formatApiDateTime(value).split(' ')[0]
</script>

<template>
  <div class="posts-page posts-catalog-page">
    <section
      v-if="can('stats')"
      class="posts-overview posts-dashboard-overview"
      aria-label="آمار آرشیو پست‌ها"
      :aria-busy="stats.loading"
    >
      <DashboardRegionSkeleton
        v-if="stats.loading"
        class="posts-stats-skeleton"
        variant="metrics"
        :metric-count="3"
        label="آمار آرشیو پست‌ها"
      />
      <BaseErrorState
        v-else-if="stats.error"
        class="posts-stats-error"
        :message="stats.error"
        :retryable="stats.status !== 403"
        @retry="load('stats')"
      />
      <DashboardMetricCard
        v-for="metric in metrics"
        v-else
        :key="metric.key"
        :metric="metric"
      />
    </section>

    <BaseCard class="posts-library">
      <div
        class="posts-type-tabs"
        role="group"
        aria-label="نوع محتوای فهرست"
      >
        <button
          v-for="tab in typeTabs"
          :key="tab.value"
          type="button"
          :aria-pressed="filters.post_types === tab.value"
          :class="{ 'is-active': filters.post_types === tab.value }"
          @click="setFilter('post_types', tab.value)"
        >
          <BaseIcon
            v-if="!tab.value"
            :name="tab.icon"
          />{{ tab.label }}
        </button>
      </div>
      <div class="posts-toolbar">
        <BaseListingSearch
          :model-value="filters.q"
          label="جست‌وجوی عنوان، نامک یا IMDb"
          placeholder="جست‌وجو…"
          hide-label
          :maxlength="255"
          @search="setFilter('q', $event)"
        />
        <div class="posts-status-select">
          <label
            class="sr-only"
            for="posts-status"
          >وضعیت انتشار</label><BaseSelect
            id="posts-status"
            :model-value="filters.statuses"
            :options="statusOptions"
            :selected-label="filters.statuses.includes(',') ? 'چند وضعیت انتخاب‌شده' : ''"
            @update:model-value="setFilter('statuses', $event)"
          />
        </div>
        <PostsFilters
          :filters="filters"
          @apply="apply"
        />
      </div>
      <div
        v-if="chips.length && !queryError"
        class="posts-active-filters"
        aria-label="فیلترهای فعال"
      >
        <button
          v-for="chip in chips"
          :key="`${chip.key}-${chip.value || ''}`"
          type="button"
          :aria-label="`حذف فیلتر ${chip.label}`"
          @click="removeChip(chip)"
        >
          <bdi>{{ chip.label }}</bdi><BaseIcon name="close-circle" />
        </button>
        <button
          type="button"
          class="posts-reset"
          @click="reset"
        >
          پاک کردن همه
        </button>
      </div>
      <div class="posts-results-bar">
        <p
          aria-live="polite"
          role="status"
        >
          <template v-if="list.loading">
            در حال دریافت پست‌ها…
          </template><template v-else-if="list.meta && !list.error && !queryError">
            <strong>{{ postNumber(list.meta.total) }}</strong> پست {{ chips.length ? 'مطابق فیلترها' : 'در کتابخانه' }}
          </template><template v-else>
            فهرست پست‌ها
          </template>
        </p>
        <div class="posts-view-controls">
          <BaseRefreshButton
            :loading="list.loading || stats.loading"
            label="به‌روزرسانی پست‌ها"
            @click="refresh"
          />
          <span class="posts-order"><BaseIcon :name="filters.direction === 'asc' ? 'arrow-up-01' : 'arrow-down-01'" />{{ postSortLabel(filters) }}</span><div
            class="posts-view-switch"
            role="group"
            aria-label="شیوه نمایش پست‌ها"
          >
            <button
              type="button"
              aria-label="نمایش فهرستی"
              :aria-pressed="view === 'list'"
              @click="view = 'list'"
            >
              <BaseIcon name="task" />
            </button><button
              type="button"
              aria-label="نمایش پوسترها"
              :aria-pressed="view === 'grid'"
              @click="view = 'grid'"
            >
              <BaseIcon name="category" />
            </button>
          </div>
        </div>
      </div>

      <BaseErrorState
        v-if="queryError"
        :message="queryError"
      />
      <div
        v-if="queryError"
        class="posts-error-actions"
      >
        <BaseButton
          variant="secondary"
          @click="reset"
        >
          بازنشانی فیلترهای نشانی
        </BaseButton>
      </div>
      <div
        v-else-if="list.loading"
        class="posts-loading"
        :class="{ 'posts-loading--grid': view === 'grid' }"
        role="status"
        aria-busy="true"
        aria-label="دریافت فهرست پست‌ها"
      >
        <div
          v-for="index in 6"
          :key="index"
          class="posts-loading-row"
        >
          <BaseSkeleton class="posts-loading-poster" /><div><BaseSkeleton style="width: 65%; height: 16px" /><BaseSkeleton style="width: 40%; height: 10px; margin-top: 12px" /></div><BaseSkeleton class="posts-loading-status" />
        </div>
      </div>
      <BaseErrorState
        v-else-if="list.error"
        :message="list.error"
        :retryable="list.status !== 403"
        @retry="load('list')"
      />
      <BaseEmptyState
        v-else-if="!list.data.length"
        :filtered="Boolean(chips.length) || filters.page > 1"
        icon="monitor"
        :title="chips.length ? 'پستی با این مشخصات پیدا نشد' : filters.page > 1 ? 'این صفحه پستی ندارد' : 'هنوز پستی ثبت نشده است'"
        :description="chips.length ? 'عبارت جست‌وجو یا فیلترها را تغییر دهید تا به محتوای موردنظر برسید.' : filters.page > 1 ? 'برای مشاهده محتوای موجود به صفحه اول برگردید.' : 'فیلم‌ها و سریال‌های ثبت‌شده در آرشیو، اینجا نمایش داده می‌شوند.'"
      >
        <BaseButton
          v-if="chips.length"
          variant="secondary"
          @click="reset"
        >
          پاک کردن فیلترها
        </BaseButton>
        <BaseButton
          v-else-if="filters.page > 1"
          variant="secondary"
          @click="changePage(1)"
        >
          رفتن به صفحه اول
        </BaseButton>
      </BaseEmptyState>
      <template v-else>
        <div
          v-if="view === 'list'"
          class="table-scroll posts-table-scroll"
          role="region"
          aria-label="جدول فیلم‌ها و سریال‌ها"
          tabindex="0"
        >
          <table class="posts-table">
            <caption class="sr-only">
              فهرست پست‌ها؛ {{ postSortLabel(filters) }}
            </caption>
            <thead>
              <tr>
                <th
                  v-for="column in columns"
                  :key="column.key"
                  scope="col"
                  :aria-sort="columnOrder(column.key)"
                >
                  <button
                    type="button"
                    class="posts-sort-button"
                    :class="{ 'is-active': filters.sort === column.key }"
                    :aria-label="columnSortLabel(column)"
                    :title="columnSortLabel(column)"
                    @click="sortBy(column.key)"
                  >
                    {{ column.label }}<BaseIcon :name="filters.sort === column.key ? (filters.direction === 'asc' ? 'arrow-up-01' : 'arrow-down-01') : 'arrow-down-01'" />
                  </button>
                </th><th
                  v-if="canManage"
                  scope="col"
                >
                  <span class="sr-only">جزئیات</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="post in list.data"
                :key="post.id"
              >
                <th scope="row">
                  <div class="posts-row-identity">
                    <PostVisual :post="post" /><div class="posts-title-copy">
                      <button
                        v-if="can('show')"
                        type="button"
                        class="posts-title-button"
                        dir="auto"
                        @click="showPost(post)"
                      >
                        {{ postTitle(post) }}
                      </button><strong
                        v-else
                        dir="auto"
                      >{{ postTitle(post) }}</strong><span
                        v-if="post.title_fa && post.title_fa !== post.title"
                        dir="auto"
                      >{{ post.title }}</span><small><bdi dir="ltr">#{{ post.id }}</bdi><template v-if="post.imdb_id"><i /> <bdi dir="ltr">{{ post.imdb_id }}</bdi></template></small>
                    </div>
                  </div>
                </th>
                <td>
                  <div class="posts-type-cell">
                    <span>{{ postTypeLabel(post.post_type) }}</span><small>{{ post.release_year === null ? 'سال ثبت نشده' : postYear(post.release_year) }}</small>
                  </div>
                </td>
                <td>
                  <span
                    v-if="post.imdb_rate !== null"
                    class="posts-rating"
                  ><BaseIcon name="medal-star" /><bdi>{{ postNumber(post.imdb_rate) }}</bdi><small>/ ۱۰</small></span><span
                    v-else
                    class="posts-muted"
                  >ثبت نشده</span>
                </td>
                <td><PostStatusBadge :status="post.status" /></td>
                <td>
                  <time
                    v-if="post.updated_at"
                    :datetime="post.updated_at"
                    :title="formatApiDateTime(post.updated_at)"
                  >{{ dateLabel(post.updated_at) }}</time><span
                    v-else
                    class="posts-muted"
                  >ثبت نشده</span>
                </td>
                <td v-if="canManage">
                  <div class="management-actions">
                    <RouterLink
                      :to="{ name: 'post-edit', params: { postId: post.id } }"
                      class="management-icon-button"
                      :aria-label="`مدیریت ${postTitle(post)}`"
                      title="مدیریت پست"
                    >
                      <BaseIcon name="edit" />
                    </RouterLink>

                    <button
                      v-if="can('show')"
                      type="button"
                      class="posts-quick-view"
                      :aria-label="`نگاه سریع به ${postTitle(post)}`"
                      @click="showPost(post)"
                    >
                      <BaseIcon name="eye" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div
          v-else
          class="posts-poster-grid"
        >
          <article
            v-for="post in list.data"
            :key="post.id"
            class="posts-poster-card"
          >
            <div class="posts-poster-cover">
              <PostVisual :post="post" /><PostStatusBadge :status="post.status" /><span
                v-if="post.imdb_rate !== null"
                class="posts-poster-rating"
              ><BaseIcon name="medal-star" />{{ postNumber(post.imdb_rate) }}</span><button
                v-if="can('show')"
                type="button"
                :aria-label="`نگاه سریع به ${postTitle(post)}`"
                @click="showPost(post)"
              >
                <BaseIcon name="eye" />نگاه سریع
              </button>
            </div>
            <div class="posts-poster-copy">
              <h3>
                <button
                  v-if="can('show')"
                  type="button"
                  dir="auto"
                  @click="showPost(post)"
                >
                  {{ postTitle(post) }}
                </button><span
                  v-else
                  dir="auto"
                >{{ postTitle(post) }}</span>
              </h3><p
                v-if="post.title_fa && post.title_fa !== post.title"
                dir="auto"
              >
                {{ post.title }}
              </p><div><span>{{ postTypeLabel(post.post_type) }}</span><span>{{ post.release_year === null ? 'سال نامشخص' : postYear(post.release_year) }}</span></div>
              <div
                v-if="canManage"
                class="management-actions posts-card-actions"
              >
                <RouterLink
                  :to="{ name: 'post-edit', params: { postId: post.id } }"
                  class="management-icon-button"
                  :aria-label="`مدیریت ${postTitle(post)}`"
                >
                  <BaseIcon name="edit" />
                </RouterLink>
              </div>
            </div>
          </article>
        </div>
      </template>

      <footer
        v-if="list.meta && !list.loading && !list.error && !queryError && list.meta.total > 0"
        class="posts-pagination"
      >
        <span>{{ list.meta.from === null ? 'بدون نتیجه در این صفحه' : `${postNumber(list.meta.from)} تا ${postNumber(list.meta.to)}` }} از {{ postNumber(list.meta.total) }} پست</span>
        <nav aria-label="صفحه‌بندی پست‌ها">
          <button
            type="button"
            aria-label="صفحه قبل"
            :disabled="list.meta.current_page <= 1"
            @click="changePage(list.meta.current_page - 1)"
          >
            <BaseIcon name="arrow-right-01" />
          </button><template
            v-for="page in pageItems"
            :key="page"
          >
            <button
              v-if="typeof page === 'number'"
              type="button"
              :aria-label="`صفحه ${postNumber(page)}`"
              :aria-current="page === list.meta.current_page ? 'page' : undefined"
              @click="changePage(page)"
            >
              {{ postNumber(page) }}
            </button><span
              v-else
              aria-hidden="true"
            >…</span>
          </template><button
            type="button"
            aria-label="صفحه بعد"
            :disabled="list.meta.current_page >= list.meta.last_page"
            @click="changePage(list.meta.current_page + 1)"
          >
            <BaseIcon name="arrow-left-01" />
          </button>
        </nav>
      </footer>
    </BaseCard>
    <BaseCreateFab
      v-if="createActions.length"
      label="افزودن پست جدید"
      :actions="createActions"
      @action="createPost"
    />
    <PostImdbCreateDialog
      :open="imdbDialogOpen"
      :allowed="can('createFromImdb')"
      @close="imdbDialogOpen = false"
      @created="imported"
    />
    <PostDetailsDialog
      :post-id="selectedPost"
      :allowed="can('show')"
      @close="selectedPost = null"
    />
  </div>
</template>
