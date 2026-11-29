<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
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
import LanguageStats from '../components/languages/LanguageStats.vue'
import LanguageListSkeleton from '../components/languages/LanguageListSkeleton.vue'
import { useLanguages } from '../composables/useLanguages.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { languageNumber as number, languagePageSizes, languageSortFields } from '../utils/languages.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/posts.css'
import '../styles/languages.css'

const { list, stats, filters, sort, visible, returnQuery, allowed, load, loadStats, search, resize, changePage, sortBy, changeSort, changeDirection, reset } = useLanguages(useRoute(), useRouter())
usePageLoading(() => list.loading || stats.loading)
const filtered = computed(() => Boolean(filters.q || filters.page > 1))
const editLink = item => ({ name: 'language-edit', params: { languageId: String(item.id) }, query: returnQuery.value })
const actionLabel = computed(() => allowed('update') ? 'ویرایش' : 'مشاهده')
function refresh() { load(); loadStats() }
</script>
<template>
  <div class="languages-page">
    <LanguageStats
      v-if="allowed('stats')"
      v-bind="stats"
      @retry="loadStats"
    />
    <BaseCard class="posts-library language-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="global" /></span><div><h2>زبان‌های آرشیو</h2><p>نام، نامک و تعداد پست‌های هر زبان، در یک نگاه.</p></div>
        </div>
        <BaseRefreshButton
          :loading="list.loading || stats.loading"
          label="تازه‌سازی زبان‌ها و آمار"
          @click="refresh"
        />
      </header>
      <div class="language-toolbar">
        <BaseListingSearch
          :model-value="filters.q"
          label="جست‌وجو در همه زبان‌ها"
          placeholder="نام زبان یا نامک را جست‌وجو کنید…"
          :maxlength="255"
          @search="search"
        />
        <div class="language-select-field">
          <label for="language-page-size">تعداد نمایش</label><BaseSelect
            id="language-page-size"
            :model-value="filters.per_page"
            :options="languagePageSizes"
            @update:model-value="resize"
          />
        </div>
      </div>
      <div class="language-list-caption">
        <p role="status">
          {{ list.loading ? 'در حال دریافت زبان‌ها…' : list.meta ? `${number(list.meta.total)} زبان${filters.q ? ' مطابق جست‌وجو' : ' در آرشیو'}` : 'فهرست زبان‌ها' }}
        </p>
        <div class="language-sort-controls">
          <label for="language-sort">مرتب‌سازی همین صفحه</label>
          <BaseSelect
            id="language-sort"
            :model-value="sort.sort_by"
            :options="languageSortFields"
            @update:model-value="changeSort"
          />
          <button
            type="button"
            class="management-icon-button"
            :aria-label="`ترتیب ${sort.sort_direction === 'asc' ? 'صعودی؛ تغییر به نزولی' : 'نزولی؛ تغییر به صعودی'}`"
            @click="changeDirection(sort.sort_direction === 'asc' ? 'desc' : 'asc')"
          >
            <BaseIcon :name="sort.sort_direction === 'asc' ? 'arrow-up-01' : 'arrow-down-01'" />
          </button>
        </div>
      </div>
      <LanguageListSkeleton v-if="list.loading" />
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
          :filtered="filtered"
          :title="filtered ? 'زبانی پیدا نشد' : 'هنوز زبانی ثبت نشده است'"
          :description="filtered ? 'عبارت دیگری را جست‌وجو کنید یا به فهرست کامل برگردید.' : allowed('create') ? 'با دکمه افزودن زبان، اولین زبان آرشیو را ثبت کنید.' : 'زبان‌های ثبت‌شده در این بخش نمایش داده می‌شوند.'"
        >
          <BaseButton
            v-if="filtered"
            variant="secondary"
            @click="reset"
          >
            نمایش همه زبان‌ها
          </BaseButton>
        </BaseEmptyState>
        <template v-else>
          <div
            class="table-scroll language-table-scroll"
            role="region"
            tabindex="0"
            aria-label="جدول زبان‌ها"
          >
            <table class="posts-table language-table">
              <caption class="sr-only">
                زبان‌ها؛ مرتب‌سازی ستون‌ها فقط روی ردیف‌های همین صفحه اعمال می‌شود.
              </caption>
              <thead>
                <tr>
                  <BaseSortHeader
                    field="name"
                    label="زبان"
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
                  v-for="language in visible"
                  :key="language.id"
                >
                  <th scope="row">
                    <div class="language-identity">
                      <RouterLink
                        v-if="allowed('show')"
                        :to="editLink(language)"
                      >
                        {{ language.name }}
                      </RouterLink><strong v-else>{{ language.name }}</strong><small>شناسه <bdi dir="ltr">#{{ language.id }}</bdi></small>
                    </div>
                  </th>
                  <td>
                    <div class="language-slug">
                      <bdi dir="auto">{{ language.slug }}</bdi><BaseCopyButton
                        :value="language.slug"
                        label="نامک زبان"
                      />
                    </div>
                  </td>
                  <td><span class="language-count">{{ number(language.post_count) }}<small>پست</small></span></td>
                  <td><time :datetime="language.created_at || undefined">{{ formatApiDateTime(language.created_at) }}</time></td>
                  <td><time :datetime="language.updated_at || undefined">{{ formatApiDateTime(language.updated_at) }}</time></td>
                  <td>
                    <RouterLink
                      v-if="allowed('show')"
                      :to="editLink(language)"
                      class="language-row-action"
                      :aria-label="`${actionLabel} زبان ${language.name}`"
                    >
                      <BaseIcon :name="allowed('update') ? 'edit' : 'eye'" />{{ actionLabel }}
                    </RouterLink><span
                      v-else
                      class="language-no-action"
                    >—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="language-mobile-cards">
            <article
              v-for="language in visible"
              :key="language.id"
              class="language-mobile-card"
            >
              <header>
                <div class="language-identity">
                  <h3>{{ language.name }}</h3><small>شناسه <bdi dir="ltr">#{{ language.id }}</bdi></small>
                </div><span class="language-count">{{ number(language.post_count) }}<small>پست</small></span>
              </header>
              <div class="language-slug">
                <span>نامک</span><bdi dir="auto">{{ language.slug }}</bdi><BaseCopyButton
                  :value="language.slug"
                  label="نامک زبان"
                />
              </div>
              <dl><div><dt>تاریخ ایجاد</dt><dd><time :datetime="language.created_at || undefined">{{ formatApiDateTime(language.created_at) }}</time></dd></div><div><dt>آخرین ویرایش</dt><dd><time :datetime="language.updated_at || undefined">{{ formatApiDateTime(language.updated_at) }}</time></dd></div></dl>
              <RouterLink
                v-if="allowed('show')"
                :to="editLink(language)"
                class="language-row-action"
                :aria-label="`${actionLabel} زبان ${language.name}`"
              >
                <BaseIcon :name="allowed('update') ? 'edit' : 'eye'" />{{ actionLabel }} زبان
              </RouterLink>
            </article>
          </div>
        </template>
        <AdminPagination
          v-if="list.meta && list.meta.total"
          :meta="list.meta"
          label="صفحه‌بندی زبان‌ها"
          @page="changePage"
        />
      </template>
    </BaseCard>
    <BaseCreateFab
      v-if="allowed('create')"
      label="افزودن زبان"
      :to="{ name: 'language-create', query: returnQuery }"
    />
  </div>
</template>
