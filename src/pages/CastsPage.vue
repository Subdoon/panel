<script setup>
import { computed, ref } from 'vue'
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
import CastAvatar from '../components/casts/CastAvatar.vue'
import CastStats from '../components/casts/CastStats.vue'
import CastListSkeleton from '../components/casts/CastListSkeleton.vue'
import { useCatalogList } from '../composables/useCatalogList.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { castCatalog } from '../services/catalog.js'
import { castNumber as number, castPageSizes, castSortFields, castTypes, castTypeLabel, castName } from '../utils/casts.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/posts.css'
import '../styles/casts.css'
const { list, stats, filters, local, sort, visible, allowed, load, loadStats, search, resize, reset, sortBy } = useCatalogList(castCatalog)
usePageLoading(() => list.loading || stats.loading)
const expanded = ref(false)
const hasFilters = computed(() => Boolean(filters.q || local.cast_type || filters.page > 1))
const editLabel = computed(() => allowed('update') || allowed('createSeo') || allowed('updateSeo') ? 'ویرایش' : 'مشاهده')
function refresh() { load(); loadStats() }
const destination = cast => ({ name: 'cast-edit', params: { castId: String(cast.id) } })
</script>
<template>
  <div class="casts-page">
    <CastStats
      v-if="allowed('stats')"
      v-bind="stats"
      @retry="loadStats"
    />
    <BaseCard class="posts-library cast-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="profile-2user-bulk" /></span><div><h2>هنرمندان و سازندگان آثار</h2><p>چهره‌ها، نقش‌ها و صفحه معرفی هنرمندان را مدیریت کنید.</p></div>
        </div>
        <BaseRefreshButton
          :loading="list.loading || stats.loading"
          label="تازه‌سازی هنرمندان و آمار"
          @click="refresh"
        />
      </header>
      <div class="cast-toolbar">
        <BaseListingSearch
          :model-value="filters.q"
          label="جست‌وجو در همه هنرمندان"
          placeholder="نام اصلی، نام فارسی یا نامک…"
          :maxlength="255"
          @search="search"
        />
        <div class="cast-page-size">
          <label for="cast-page-size">تعداد نمایش</label><BaseSelect
            id="cast-page-size"
            :model-value="filters.per_page"
            :options="castPageSizes"
            aria-label="تعداد هنرمند در هر صفحه"
            @update:model-value="resize"
          />
        </div>
        <BaseButton
          variant="secondary"
          :aria-expanded="expanded"
          aria-controls="cast-page-tools"
          @click="expanded = !expanded"
        >
          <BaseIcon name="filter" />تنظیم نمایش<span
            v-if="local.cast_type"
            class="cast-filter-dot"
          />
        </BaseButton>
      </div>
      <div
        v-show="expanded"
        id="cast-page-tools"
        class="cast-local-filters"
      >
        <p><BaseIcon name="info-circle" />فیلتر نقش و مرتب‌سازی، روی هنرمندان همین صفحه اعمال می‌شوند. جست‌وجوی بالا در کل آرشیو است.</p>
        <div class="cast-select-field">
          <label for="cast-role-filter">نقش در این صفحه</label><BaseSelect
            id="cast-role-filter"
            v-model="local.cast_type"
            :options="[{ value: '', label: 'همه نقش‌ها' }, ...castTypes]"
            :disabled="list.loading"
          />
        </div>
        <div class="cast-select-field">
          <label for="cast-sort">مرتب‌سازی این صفحه</label><BaseSelect
            id="cast-sort"
            v-model="sort.sort_by"
            :options="castSortFields"
          />
        </div>
        <div class="cast-select-field">
          <label for="cast-direction">ترتیب نمایش</label><BaseSelect
            id="cast-direction"
            v-model="sort.sort_direction"
            :options="[{ value: 'asc', label: 'صعودی' }, { value: 'desc', label: 'نزولی' }]"
          />
        </div>
      </div>
      <div
        class="cast-list-caption"
        aria-live="polite"
      >
        <span>{{ list.loading ? 'در حال دریافت هنرمندان…' : list.meta ? `${number(list.meta.total)} هنرمند${filters.q ? ' مطابق جست‌وجو' : ' در آرشیو'}` : 'فهرست هنرمندان' }}<template v-if="local.cast_type && !list.loading"> · {{ number(visible.length) }} مورد در این صفحه</template></span><span>مرتب‌سازی در همین صفحه</span><button
          v-if="hasFilters"
          type="button"
          class="cast-reset"
          @click="reset"
        >
          پاک کردن جست‌وجو و فیلتر
        </button>
      </div>
      <CastListSkeleton v-if="list.loading" />
      <BaseErrorState
        v-else-if="list.error"
        :message="list.error"
        :retryable="list.status !== 403"
        @retry="load()"
      />
      <template v-else>
        <BaseEmptyState
          v-if="!visible.length"
          icon="profile-2user-bulk"
          :filtered="hasFilters"
          :title="local.cast_type && list.data.length ? 'هنرمندی با این نقش در این صفحه نیست' : hasFilters ? 'هنرمندی پیدا نشد' : 'هنوز هنرمندی ثبت نشده است'"
          :description="local.cast_type ? 'نقش را تغییر دهید یا صفحه دیگری را بررسی کنید.' : hasFilters ? 'نام دیگری را جست‌وجو کنید یا فیلترها را پاک کنید.' : allowed('create') ? 'با دکمه افزودن هنرمند، اولین چهره آرشیو را ثبت کنید.' : 'هنرمندان ثبت‌شده در این بخش نمایش داده می‌شوند.'"
        >
          <BaseButton
            v-if="hasFilters"
            variant="secondary"
            @click="reset"
          >
            نمایش همه هنرمندان
          </BaseButton>
        </BaseEmptyState>
        <template v-else>
          <div
            class="table-scroll cast-table-scroll"
            role="region"
            tabindex="0"
            aria-label="جدول هنرمندان"
          >
            <table class="posts-table cast-table">
              <caption class="sr-only">
                هنرمندان؛ مرتب‌سازی روی ردیف‌های همین صفحه انجام می‌شود.
              </caption>
              <thead>
                <tr>
                  <BaseSortHeader
                    field="name"
                    label="هنرمند / نام اصلی"
                    :sort="sort"
                    @sort="sortBy"
                  /><BaseSortHeader
                    field="name_fa"
                    label="نام فارسی"
                    :sort="sort"
                    @sort="sortBy"
                  /><BaseSortHeader
                    field="cast_type"
                    label="نقش"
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
              </thead>
              <tbody>
                <tr
                  v-for="cast in visible"
                  :key="cast.id"
                >
                  <th scope="row">
                    <div class="cast-identity">
                      <CastAvatar
                        :source="cast.avatar || ''"
                        :name="castName(cast)"
                      /><div>
                        <RouterLink
                          v-if="allowed('show')"
                          :to="destination(cast)"
                          dir="auto"
                        >
                          {{ cast.name }}
                        </RouterLink><strong
                          v-else
                          dir="auto"
                        >{{ cast.name }}</strong><small>شناسه <bdi dir="ltr">#{{ cast.id }}</bdi></small>
                      </div>
                    </div>
                  </th>
                  <td><span dir="auto">{{ cast.name_fa || '—' }}</span></td><td><span class="cast-role">{{ castTypeLabel(cast.cast_type) }}</span></td><td>
                    <div class="cast-slug">
                      <bdi dir="auto">{{ cast.slug }}</bdi><BaseCopyButton
                        :value="cast.slug"
                        label="نامک هنرمند"
                      />
                    </div>
                  </td><td><span class="cast-count">{{ number(cast.post_count) }}<small>پست</small></span></td><td><time :datetime="cast.created_at || undefined">{{ formatApiDateTime(cast.created_at) }}</time></td><td><time :datetime="cast.updated_at || undefined">{{ formatApiDateTime(cast.updated_at) }}</time></td>
                  <td>
                    <RouterLink
                      v-if="allowed('show')"
                      :to="destination(cast)"
                      class="management-icon-button"
                      :aria-label="`${editLabel} ${castName(cast)}`"
                    >
                      <BaseIcon :name="editLabel === 'ویرایش' ? 'edit' : 'eye'" />
                    </RouterLink>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="cast-mobile-cards">
            <article
              v-for="cast in visible"
              :key="cast.id"
              class="cast-mobile-card"
            >
              <header>
                <CastAvatar
                  :source="cast.avatar || ''"
                  :name="castName(cast)"
                /><div>
                  <h3 dir="auto">
                    {{ castName(cast) }}
                  </h3><small dir="auto">{{ cast.name }}</small>
                </div><span class="cast-count">{{ number(cast.post_count) }}<small>پست</small></span>
              </header>
              <div class="cast-card-role">
                <span class="cast-role">{{ castTypeLabel(cast.cast_type) }}</span><small>شناسه <bdi dir="ltr">#{{ cast.id }}</bdi></small>
              </div>
              <div class="cast-slug">
                <bdi dir="auto">{{ cast.slug }}</bdi><BaseCopyButton
                  :value="cast.slug"
                  label="نامک هنرمند"
                />
              </div>
              <dl><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(cast.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(cast.updated_at) }}</dd></div></dl>
              <RouterLink
                v-if="allowed('show')"
                :to="destination(cast)"
                class="base-button base-button--secondary"
              >
                <BaseIcon :name="editLabel === 'ویرایش' ? 'edit' : 'eye'" />{{ editLabel }} هنرمند
              </RouterLink>
            </article>
          </div>
        </template>
        <AdminPagination
          v-if="list.meta && list.meta.last_page > 1"
          :meta="list.meta"
          label="صفحه‌بندی هنرمندان"
          @page="load"
        />
      </template>
    </BaseCard>
    <BaseCreateFab
      v-if="allowed('create')"
      label="افزودن هنرمند"
      :to="{ name: 'cast-create' }"
    />
  </div>
</template>
