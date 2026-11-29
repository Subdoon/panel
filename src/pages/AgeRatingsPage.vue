<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseFormField from '../components/base/BaseFormField.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import BaseSortHeader from '../components/base/BaseSortHeader.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import AdminPagination from '../components/admins/AdminPagination.vue'
import AgeRatingStats from '../components/age-ratings/AgeRatingStats.vue'
import AgeRatingListSkeleton from '../components/age-ratings/AgeRatingListSkeleton.vue'
import { useCatalogList } from '../composables/useCatalogList.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { ageRatingCatalog } from '../services/catalog.js'
import { ageRatingNumber as number, ageRatingPageSizes, ageRatingSortFields } from '../utils/ageRatings.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/posts.css'
import '../styles/age-ratings.css'
const { list, stats, filters, local, sort, visible, allowed, load, loadStats, search, resize, reset, sortBy } = useCatalogList(ageRatingCatalog)
usePageLoading(() => list.loading || stats.loading)
const expanded = ref(false)
const localActive = computed(() => Boolean(local.name || local.slug))
const hasFilters = computed(() => Boolean(filters.q || localActive.value || filters.page > 1))
function refresh() { load(); loadStats() }
</script>
<template>
  <div class="age-ratings-page">
    <AgeRatingStats
      v-if="allowed('stats')"
      v-bind="stats"
      @retry="loadStats"
    />
    <BaseCard class="posts-library age-rating-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="shield-tick" /></span><div><h2>رده‌های سنی</h2><p>رده‌های سنی فیلم‌ها و سریال‌ها و صفحه معرفی آن‌ها را مدیریت کنید.</p></div>
        </div><BaseRefreshButton
          :loading="list.loading || stats.loading"
          label="تازه‌سازی رده‌های سنی و آمار"
          @click="refresh"
        />
      </header>
      <div class="age-rating-toolbar">
        <BaseListingSearch
          :model-value="filters.q"
          label="جست‌وجو در همه رده‌های سنی"
          placeholder="نام رده سنی یا نامک را جست‌وجو کنید…"
          :maxlength="255"
          @search="search"
        />
        <div class="age-rating-page-size">
          <label for="age-rating-page-size">تعداد نمایش</label><BaseSelect
            id="age-rating-page-size"
            :model-value="filters.per_page"
            :options="ageRatingPageSizes"
            aria-label="تعداد رده سنی در هر صفحه"
            @update:model-value="resize"
          />
        </div>
        <BaseButton
          variant="secondary"
          :aria-expanded="expanded"
          aria-controls="age-rating-page-filters"
          @click="expanded = !expanded"
        >
          <BaseIcon name="filter" />فیلتر این صفحه<span
            v-if="localActive"
            class="age-rating-filter-dot"
          />
        </BaseButton>
      </div>
      <div
        v-show="expanded"
        id="age-rating-page-filters"
        class="age-rating-local-filters"
      >
        <p><BaseIcon name="info-circle" />فیلتر نام و نامک و مرتب‌سازی فقط روی ردیف‌های همین صفحه اعمال می‌شوند.</p>
        <BaseFormField
          v-slot="{ control }"
          label="فیلتر نام رده سنی"
        >
          <input
            v-bind="control"
            v-model="local.name"
            maxlength="255"
            placeholder="نام رده سنی در این صفحه"
          />
        </BaseFormField>
        <BaseFormField
          v-slot="{ control }"
          label="فیلتر نامک"
        >
          <input
            v-bind="control"
            v-model="local.slug"
            maxlength="255"
            dir="auto"
            placeholder="نامک در این صفحه"
          />
        </BaseFormField>
        <div class="age-rating-select-field">
          <label for="age-rating-sort">مرتب‌سازی این صفحه</label><BaseSelect
            id="age-rating-sort"
            v-model="sort.sort_by"
            :options="ageRatingSortFields"
          />
        </div>
        <div class="age-rating-select-field">
          <label for="age-rating-direction">ترتیب نمایش</label><BaseSelect
            id="age-rating-direction"
            v-model="sort.sort_direction"
            :options="[{ value: 'asc', label: 'صعودی' }, { value: 'desc', label: 'نزولی' }]"
          />
        </div>
        <BaseButton
          v-if="localActive"
          variant="secondary"
          @click="local.name = ''; local.slug = ''"
        >
          پاک کردن فیلترها
        </BaseButton>
      </div>
      <div
        class="age-rating-list-caption"
        aria-live="polite"
      >
        <span>{{ list.loading ? 'در حال دریافت رده‌های سنی…' : list.meta ? `${number(list.meta.total)} رده سنی${filters.q ? ' مطابق جست‌وجو' : ' در آرشیو'}` : 'فهرست رده‌های سنی' }}<template v-if="localActive && !list.loading"> · {{ number(visible.length) }} ردیف در این صفحه</template></span><span>مرتب‌سازی در همین صفحه</span>
      </div>
      <AgeRatingListSkeleton v-if="list.loading" />
      <BaseErrorState
        v-else-if="list.error"
        :message="list.error"
        :retryable="list.status !== 403"
        @retry="load()"
      />
      <template v-else>
        <BaseEmptyState
          v-if="!visible.length"
          icon="shield-tick"
          :filtered="hasFilters"
          :title="localActive && list.data.length ? 'هیچ رده سنی با فیلتر این صفحه مطابقت ندارد' : hasFilters ? 'رده سنی پیدا نشد' : 'هنوز رده سنی ثبت نشده است'"
          :description="localActive ? 'فیلتر نام یا نامک را پاک کنید یا صفحه دیگری را ببینید.' : hasFilters ? 'عبارت دیگری را جست‌وجو کنید یا به فهرست برگردید.' : allowed('create') ? 'با دکمه افزودن، اولین رده سنی آرشیو را بسازید.' : 'رده‌های سنی ثبت‌شده در این بخش نمایش داده می‌شوند.'"
        >
          <BaseButton
            v-if="hasFilters"
            variant="secondary"
            @click="reset"
          >
            بازنشانی جست‌وجو و فیلترها
          </BaseButton>
        </BaseEmptyState>
        <template v-else>
          <div
            class="table-scroll age-rating-table-scroll"
            role="region"
            tabindex="0"
            aria-label="جدول رده‌های سنی"
          >
            <table class="posts-table age-rating-table">
              <caption class="sr-only">
                رده‌های سنی؛ مرتب‌سازی ستون‌ها روی ردیف‌های همین صفحه انجام می‌شود.
              </caption><thead>
                <tr>
                  <BaseSortHeader
                    field="name"
                    label="رده سنی"
                    :sort="sort"
                    @sort="sortBy"
                  /><BaseSortHeader
                    field="slug"
                    label="نامک"
                    :sort="sort"
                    @sort="sortBy"
                  /><BaseSortHeader
                    field="post_count"
                    label="تعداد پست"
                    :sort="sort"
                    @sort="sortBy"
                  /><BaseSortHeader
                    field="created_at"
                    label="تاریخ ایجاد"
                    :sort="sort"
                    @sort="sortBy"
                  /><BaseSortHeader
                    field="updated_at"
                    label="آخرین ویرایش"
                    :sort="sort"
                    @sort="sortBy"
                  /><th scope="col">
                    <span class="sr-only">عملیات</span>
                  </th>
                </tr>
              </thead><tbody>
                <tr
                  v-for="ageRating in visible"
                  :key="ageRating.id"
                >
                  <th scope="row">
                    <div class="age-rating-identity">
                      <span class="age-rating-mark"><BaseIcon name="shield-tick" /></span>
                      <div>
                        <RouterLink
                          v-if="allowed('show')"
                          :to="{ name: 'age-rating-edit', params: { ageRatingId: String(ageRating.id) } }"
                        >
                          <bdi>{{ ageRating.name }}</bdi>
                        </RouterLink><strong v-else><bdi>{{ ageRating.name }}</bdi></strong><small>شناسه <bdi dir="ltr">#{{ ageRating.id }}</bdi></small>
                      </div>
                    </div>
                  </th><td>
                    <div class="age-rating-slug">
                      <bdi dir="auto">{{ ageRating.slug }}</bdi><BaseCopyButton
                        :value="ageRating.slug"
                        label="نامک رده سنی"
                      />
                    </div>
                  </td><td><span class="age-rating-count">{{ number(ageRating.post_count) }}<small>پست</small></span></td><td><time :datetime="ageRating.created_at || undefined">{{ formatApiDateTime(ageRating.created_at) }}</time></td><td><time :datetime="ageRating.updated_at || undefined">{{ formatApiDateTime(ageRating.updated_at) }}</time></td><td>
                    <RouterLink
                      v-if="allowed('show')"
                      :to="{ name: 'age-rating-edit', params: { ageRatingId: String(ageRating.id) } }"
                      class="management-icon-button"
                      :aria-label="`${allowed('update') || allowed('createSeo') || allowed('updateSeo') ? 'ویرایش' : 'مشاهده'} رده سنی ${ageRating.name}`"
                    >
                      <BaseIcon :name="allowed('update') || allowed('createSeo') || allowed('updateSeo') ? 'edit' : 'eye'" />
                    </RouterLink>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="age-rating-mobile-cards">
            <article
              v-for="ageRating in visible"
              :key="ageRating.id"
              class="age-rating-mobile-card"
            >
              <header>
                <span class="age-rating-mark"><BaseIcon name="shield-tick" /></span>
                <div><h3><bdi>{{ ageRating.name }}</bdi></h3><small>شناسه <bdi dir="ltr">#{{ ageRating.id }}</bdi></small></div><span class="age-rating-count">{{ number(ageRating.post_count) }}<small>پست</small></span>
              </header><div class="age-rating-slug">
                <bdi dir="auto">{{ ageRating.slug }}</bdi><BaseCopyButton
                  :value="ageRating.slug"
                  label="نامک رده سنی"
                />
              </div><dl><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(ageRating.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(ageRating.updated_at) }}</dd></div></dl><RouterLink
                v-if="allowed('show')"
                :to="{ name: 'age-rating-edit', params: { ageRatingId: String(ageRating.id) } }"
                class="base-button base-button--secondary"
              >
                <BaseIcon name="edit" />{{ allowed('update') || allowed('createSeo') || allowed('updateSeo') ? 'ویرایش رده سنی' : 'مشاهده رده سنی' }}
              </RouterLink>
            </article>
          </div>
        </template>
        <AdminPagination
          v-if="list.meta && list.meta.last_page > 1"
          :meta="list.meta"
          label="صفحه‌بندی رده‌های سنی"
          @page="load"
        />
      </template>
    </BaseCard>
    <BaseCreateFab
      v-if="allowed('create')"
      label="افزودن رده سنی"
      :to="{ name: 'age-rating-create' }"
    />
  </div>
</template>
