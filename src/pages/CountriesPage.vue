<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import BaseSortHeader from '../components/base/BaseSortHeader.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import AdminPagination from '../components/admins/AdminPagination.vue'
import CountryStats from '../components/countries/CountryStats.vue'
import CountryListSkeleton from '../components/countries/CountryListSkeleton.vue'
import { useCatalogList } from '../composables/useCatalogList.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { countryCatalog } from '../services/catalog.js'
import { countryNumber as number, countryPageSizes, countrySortFields } from '../utils/countries.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/posts.css'
import '../styles/countries.css'

const { list, stats, filters, sort, visible, allowed, load, loadStats, search, resize, reset, sortBy } = useCatalogList(countryCatalog)
usePageLoading(() => list.loading || stats.loading)
const editable = computed(() => ['update', 'createSeo', 'updateSeo'].some(allowed))
const actionLabel = computed(() => editable.value ? 'ویرایش کشور' : 'مشاهده کشور')
const editRoute = country => ({ name: 'country-edit', params: { countryId: String(country.id) } })
function refresh() { load(); loadStats() }
</script>

<template>
  <div class="countries-page">
    <CountryStats
      v-if="allowed('stats')"
      v-bind="stats"
      @retry="loadStats"
    />
    <BaseCard class="posts-library country-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="global" /></span>
          <div><h2>کشورهای سازنده</h2><p>کشورها و محتوای صفحهٔ هر کشور را مدیریت کنید.</p></div>
        </div>
        <BaseRefreshButton
          :loading="list.loading || stats.loading"
          label="تازه‌سازی کشورها و آمار"
          @click="refresh"
        />
      </header>
      <div class="country-toolbar">
        <BaseListingSearch
          :model-value="filters.q"
          label="جست‌وجو در همه کشورها"
          placeholder="نام کشور یا نامک را جست‌وجو کنید…"
          :maxlength="255"
          @search="search"
        />
        <div class="country-page-size">
          <label for="country-page-size">تعداد نمایش</label>
          <BaseSelect
            id="country-page-size"
            :model-value="filters.per_page"
            :options="countryPageSizes"
            @update:model-value="resize"
          />
        </div>
      </div>
      <div class="country-list-controls">
        <p aria-live="polite">
          {{ list.loading ? 'در حال دریافت کشورها…' : list.meta ? `${number(list.meta.total)} کشور${filters.q ? ' مطابق جست‌وجو' : ' در آرشیو'}` : 'فهرست کشورها' }}
        </p>
        <div class="country-sort-controls">
          <label for="country-sort">مرتب‌سازی همین صفحه</label>
          <BaseSelect
            id="country-sort"
            v-model="sort.sort_by"
            :options="countrySortFields"
          />
          <button
            type="button"
            class="management-icon-button"
            :aria-label="sort.sort_direction === 'asc' ? 'ترتیب صعودی؛ تغییر به نزولی' : 'ترتیب نزولی؛ تغییر به صعودی'"
            @click="sortBy(sort.sort_by)"
          >
            <BaseIcon :name="sort.sort_direction === 'asc' ? 'arrow-up-01' : 'arrow-down-01'" />
          </button>
        </div>
      </div>
      <CountryListSkeleton v-if="list.loading" />
      <BaseErrorState
        v-else-if="list.error"
        :message="list.error"
        :retryable="list.status !== 403"
        @retry="load()"
      />
      <template v-else>
        <BaseEmptyState
          v-if="!visible.length"
          icon="global"
          :filtered="Boolean(filters.q || filters.page > 1)"
          :title="filters.q ? 'کشوری پیدا نشد' : filters.page > 1 ? 'این صفحه خالی است' : 'هنوز کشوری ثبت نشده است'"
          :description="filters.q ? 'نام یا نامک دیگری را جست‌وجو کنید.' : filters.page > 1 ? 'برای دیدن کشورها به ابتدای فهرست برگردید.' : allowed('create') ? 'با دکمه افزودن کشور، اولین کشور را ثبت کنید.' : 'کشورهای ثبت‌شده در این بخش نمایش داده می‌شوند.'"
        >
          <BaseButton
            v-if="filters.q || filters.page > 1"
            variant="secondary"
            @click="reset"
          >
            بازگشت به همه کشورها
          </BaseButton>
        </BaseEmptyState>
        <template v-else>
          <div
            class="table-scroll country-table-scroll"
            role="region"
            tabindex="0"
            aria-label="جدول کشورها"
          >
            <table class="posts-table country-table">
              <caption class="sr-only">
                کشورها؛ مرتب‌سازی ستون‌ها فقط روی همین صفحه انجام می‌شود.
              </caption>
              <thead>
                <tr>
                  <BaseSortHeader
                    field="name"
                    label="کشور"
                    :sort="sort"
                    @sort="sortBy"
                  />
                  <BaseSortHeader
                    field="slug"
                    label="نامک"
                    :sort="sort"
                    @sort="sortBy"
                  />
                  <BaseSortHeader
                    field="post_count"
                    label="تعداد پست"
                    :sort="sort"
                    @sort="sortBy"
                  />
                  <BaseSortHeader
                    field="created_at"
                    label="تاریخ ایجاد"
                    :sort="sort"
                    @sort="sortBy"
                  />
                  <BaseSortHeader
                    field="updated_at"
                    label="آخرین ویرایش"
                    :sort="sort"
                    @sort="sortBy"
                  />
                  <th scope="col">
                    عملیات
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="country in visible"
                  :key="country.id"
                >
                  <th scope="row">
                    <div class="country-identity">
                      <span class="country-row-symbol"><BaseIcon name="global" /></span>
                      <div>
                        <RouterLink
                          v-if="allowed('show')"
                          :to="editRoute(country)"
                        >
                          {{ country.name }}
                        </RouterLink><strong v-else>{{ country.name }}</strong><small>شناسه <bdi dir="ltr">#{{ country.id }}</bdi></small>
                      </div>
                    </div>
                  </th>
                  <td>
                    <div class="country-slug">
                      <bdi dir="auto">{{ country.slug }}</bdi><BaseCopyButton
                        :value="country.slug"
                        label="نامک کشور"
                      />
                    </div>
                  </td>
                  <td><span class="country-count">{{ number(country.post_count) }}<small>پست</small></span></td>
                  <td><time :datetime="country.created_at || undefined">{{ formatApiDateTime(country.created_at) }}</time></td>
                  <td><time :datetime="country.updated_at || undefined">{{ formatApiDateTime(country.updated_at) }}</time></td>
                  <td>
                    <RouterLink
                      v-if="allowed('show')"
                      :to="editRoute(country)"
                      class="country-row-action"
                      :aria-label="`${actionLabel} ${country.name}`"
                    >
                      <BaseIcon :name="editable ? 'edit' : 'eye'" />{{ editable ? 'ویرایش' : 'مشاهده' }}
                    </RouterLink><span
                      v-else
                      class="country-no-access"
                    >دسترسی محدود</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="country-mobile-cards">
            <article
              v-for="country in visible"
              :key="country.id"
              class="country-mobile-card"
            >
              <header><span class="country-row-symbol"><BaseIcon name="global" /></span><div><h3>{{ country.name }}</h3><small>شناسه <bdi dir="ltr">#{{ country.id }}</bdi></small></div><span class="country-count">{{ number(country.post_count) }}<small>پست</small></span></header>
              <div class="country-slug">
                <bdi dir="auto">{{ country.slug }}</bdi><BaseCopyButton
                  :value="country.slug"
                  label="نامک کشور"
                />
              </div>
              <dl><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(country.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(country.updated_at) }}</dd></div></dl>
              <RouterLink
                v-if="allowed('show')"
                :to="editRoute(country)"
                class="base-button base-button--secondary"
                :aria-label="`${actionLabel} ${country.name}`"
              >
                <BaseIcon :name="editable ? 'edit' : 'eye'" />{{ actionLabel }}
              </RouterLink>
            </article>
          </div>
        </template>
        <AdminPagination
          v-if="list.meta && list.meta.last_page > 1"
          :meta="list.meta"
          label="صفحه‌بندی کشورها"
          @page="load"
        />
      </template>
    </BaseCard>
    <BaseCreateFab
      v-if="allowed('create')"
      label="افزودن کشور"
      :to="{ name: 'country-create' }"
    />
  </div>
</template>
