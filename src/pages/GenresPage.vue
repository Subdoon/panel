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
import PostVisual from '../components/posts/PostVisual.vue'
import GenreStats from '../components/genres/GenreStats.vue'
import GenreListSkeleton from '../components/genres/GenreListSkeleton.vue'
import { useCatalogList } from '../composables/useCatalogList.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { genreCatalog } from '../services/catalog.js'
import { genreNumber as number, genrePageSizes, genreSortFields } from '../utils/genres.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/posts.css'
import '../styles/genres.css'
const { list, stats, filters, local, sort, visible, allowed, load, loadStats, search, resize, reset, sortBy } = useCatalogList(genreCatalog)
usePageLoading(() => list.loading || stats.loading)
const expanded = ref(false)
const localActive = computed(() => Boolean(local.name || local.slug))
const hasFilters = computed(() => Boolean(filters.q || localActive.value || filters.page > 1))
function refresh() { load(); loadStats() }
</script>
<template>
  <div class="genres-page">
    <GenreStats
      v-if="allowed('stats')"
      v-bind="stats"
      @retry="loadStats"
    />
    <BaseCard class="posts-library genre-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="category" /></span><div><h2>ژانرهای آرشیو</h2><p>مسیرهای کشف فیلم و سریال را منظم کنید.</p></div>
        </div><BaseRefreshButton
          :loading="list.loading || stats.loading"
          label="تازه‌سازی ژانرها و آمار"
          @click="refresh"
        />
      </header>
      <div class="genre-toolbar">
        <BaseListingSearch
          :model-value="filters.q"
          label="جست‌وجو در همه ژانرها"
          placeholder="نام ژانر یا نامک را جست‌وجو کنید…"
          :maxlength="255"
          @search="search"
        />
        <div class="genre-page-size">
          <label for="genre-page-size">تعداد نمایش</label><BaseSelect
            id="genre-page-size"
            :model-value="filters.per_page"
            :options="genrePageSizes"
            aria-label="تعداد ژانر در هر صفحه"
            @update:model-value="resize"
          />
        </div>
        <BaseButton
          variant="secondary"
          :aria-expanded="expanded"
          aria-controls="genre-page-filters"
          @click="expanded = !expanded"
        >
          <BaseIcon name="filter" />فیلتر این صفحه<span
            v-if="localActive"
            class="genre-filter-dot"
          />
        </BaseButton>
      </div>
      <div
        v-show="expanded"
        id="genre-page-filters"
        class="genre-local-filters"
      >
        <p><BaseIcon name="info-circle" />فیلتر نام و نامک و مرتب‌سازی فقط روی ردیف‌های همین صفحه اعمال می‌شوند.</p>
        <BaseFormField
          v-slot="{ control }"
          label="فیلتر نام ژانر"
        >
          <input
            v-bind="control"
            v-model="local.name"
            maxlength="255"
            placeholder="نام ژانر در این صفحه"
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
        <div class="genre-select-field">
          <label for="genre-sort">مرتب‌سازی این صفحه</label><BaseSelect
            id="genre-sort"
            v-model="sort.sort_by"
            :options="genreSortFields"
          />
        </div>
        <div class="genre-select-field">
          <label for="genre-direction">ترتیب نمایش</label><BaseSelect
            id="genre-direction"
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
        class="genre-list-caption"
        aria-live="polite"
      >
        <span>{{ list.loading ? 'در حال دریافت ژانرها…' : list.meta ? `${number(list.meta.total)} ژانر${filters.q ? ' مطابق جست‌وجو' : ' در آرشیو'}` : 'فهرست ژانرها' }}<template v-if="localActive && !list.loading"> · {{ number(visible.length) }} ردیف در این صفحه</template></span><span>مرتب‌سازی در همین صفحه</span>
      </div>
      <GenreListSkeleton v-if="list.loading" />
      <BaseErrorState
        v-else-if="list.error"
        :message="list.error"
        :retryable="list.status !== 403"
        @retry="load()"
      />
      <template v-else>
        <BaseEmptyState
          v-if="!visible.length"
          icon="category"
          :filtered="hasFilters"
          :title="localActive && list.data.length ? 'ژانری مطابق فیلتر این صفحه نیست' : hasFilters ? 'ژانری پیدا نشد' : 'هنوز ژانری ثبت نشده است'"
          :description="localActive ? 'فیلتر نام یا نامک را پاک کنید یا صفحه دیگری را ببینید.' : hasFilters ? 'عبارت دیگری را جست‌وجو کنید یا به فهرست برگردید.' : allowed('create') ? 'با دکمه افزودن، اولین ژانر آرشیو را بسازید.' : 'ژانرهای ثبت‌شده در این بخش نمایش داده می‌شوند.'"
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
            class="table-scroll genre-table-scroll"
            role="region"
            tabindex="0"
            aria-label="جدول ژانرها"
          >
            <table class="posts-table genre-table">
              <caption class="sr-only">
                ژانرها؛ مرتب‌سازی ستون‌ها روی ردیف‌های همین صفحه انجام می‌شود.
              </caption><thead>
                <tr>
                  <BaseSortHeader
                    field="name"
                    label="ژانر"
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
                  v-for="genre in visible"
                  :key="genre.id"
                >
                  <th scope="row">
                    <div class="genre-identity">
                      <PostVisual
                        class="genre-thumbnail"
                        collection="post_thumbnail"
                        :post="{ images: [{ collection: 'post_thumbnail', url: genre.thumbnail }] }"
                      /><div>
                        <RouterLink
                          v-if="allowed('show')"
                          :to="{ name: 'genre-edit', params: { genreId: String(genre.id) } }"
                        >
                          {{ genre.name }}
                        </RouterLink><strong v-else>{{ genre.name }}</strong><small>شناسه <bdi dir="ltr">#{{ genre.id }}</bdi></small>
                      </div>
                    </div>
                  </th><td>
                    <div class="genre-slug">
                      <bdi dir="auto">{{ genre.slug }}</bdi><BaseCopyButton
                        :value="genre.slug"
                        label="نامک ژانر"
                      />
                    </div>
                  </td><td><span class="genre-count">{{ number(genre.post_count) }}<small>پست</small></span></td><td><time :datetime="genre.created_at || undefined">{{ formatApiDateTime(genre.created_at) }}</time></td><td><time :datetime="genre.updated_at || undefined">{{ formatApiDateTime(genre.updated_at) }}</time></td><td>
                    <RouterLink
                      v-if="allowed('show')"
                      :to="{ name: 'genre-edit', params: { genreId: String(genre.id) } }"
                      class="management-icon-button"
                      :aria-label="`${allowed('update') || allowed('createSeo') || allowed('updateSeo') ? 'ویرایش' : 'مشاهده'} ژانر ${genre.name}`"
                    >
                      <BaseIcon :name="allowed('update') || allowed('createSeo') || allowed('updateSeo') ? 'edit' : 'eye'" />
                    </RouterLink>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="genre-mobile-cards">
            <article
              v-for="genre in visible"
              :key="genre.id"
              class="genre-mobile-card"
            >
              <header>
                <PostVisual
                  class="genre-thumbnail"
                  collection="post_thumbnail"
                  :post="{ images: [{ collection: 'post_thumbnail', url: genre.thumbnail }] }"
                /><div><h3>{{ genre.name }}</h3><small>شناسه <bdi dir="ltr">#{{ genre.id }}</bdi></small></div><span class="genre-count">{{ number(genre.post_count) }}<small>پست</small></span>
              </header><div class="genre-slug">
                <bdi dir="auto">{{ genre.slug }}</bdi><BaseCopyButton
                  :value="genre.slug"
                  label="نامک ژانر"
                />
              </div><dl><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(genre.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(genre.updated_at) }}</dd></div></dl><RouterLink
                v-if="allowed('show')"
                :to="{ name: 'genre-edit', params: { genreId: String(genre.id) } }"
                class="base-button base-button--secondary"
              >
                <BaseIcon name="edit" />{{ allowed('update') || allowed('createSeo') || allowed('updateSeo') ? 'ویرایش ژانر' : 'مشاهده ژانر' }}
              </RouterLink>
            </article>
          </div>
        </template>
        <AdminPagination
          v-if="list.meta && list.meta.last_page > 1"
          :meta="list.meta"
          label="صفحه‌بندی ژانرها"
          @page="load"
        />
      </template>
    </BaseCard>
    <BaseCreateFab
      v-if="allowed('create')"
      label="افزودن ژانر"
      :to="{ name: 'genre-create' }"
    />
  </div>
</template>
