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
import StreamingChannelStats from '../components/streaming-channels/StreamingChannelStats.vue'
import StreamingChannelListSkeleton from '../components/streaming-channels/StreamingChannelListSkeleton.vue'
import { useCatalogList } from '../composables/useCatalogList.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { channelCatalog } from '../services/catalog.js'
import { channelNumber as number, channelPageSizes, channelSortFields } from '../utils/streamingChannels.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/posts.css'
import '../styles/streaming-channels.css'

const { list, stats, filters, sort, visible, allowed, load, loadStats, search, resize, reset, sortBy } = useCatalogList(channelCatalog)
usePageLoading(() => list.loading || stats.loading)
const editable = computed(() => allowed('update') || allowed('createSeo') || allowed('updateSeo'))
const filtered = computed(() => Boolean(filters.q || filters.page > 1))
const destination = channel => ({ name: 'streaming-channel-edit', params: { streamingChannelId: String(channel.id) } })
function refresh() { load(); loadStats() }
</script>

<template>
  <div class="channels-page">
    <StreamingChannelStats
      v-if="allowed('stats')"
      v-bind="stats"
      @retry="loadStats"
    />
    <BaseCard class="posts-library channel-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="video-play" /></span>
          <div><h2>شبکه‌های پخش</h2><p>شبکه‌ها و سرویس‌های پخش فیلم و سریال را مدیریت کنید.</p></div>
        </div>
        <BaseRefreshButton
          :loading="list.loading || stats.loading"
          label="تازه‌سازی شبکه‌ها و آمار"
          @click="refresh"
        />
      </header>
      <div class="channel-toolbar">
        <BaseListingSearch
          :model-value="filters.q"
          label="جست‌وجو در همه شبکه‌ها"
          placeholder="نام شبکه یا نامک را بنویسید…"
          :maxlength="255"
          @search="search"
        />
        <div class="channel-select-field channel-page-size">
          <label for="channel-page-size">تعداد نمایش</label>
          <BaseSelect
            id="channel-page-size"
            :model-value="filters.per_page"
            :options="channelPageSizes"
            @update:model-value="resize"
          />
        </div>
        <div class="channel-select-field channel-sort-field">
          <label for="channel-sort">مرتب‌سازی این صفحه</label>
          <BaseSelect
            id="channel-sort"
            v-model="sort.sort_by"
            :options="channelSortFields"
          />
        </div>
        <BaseButton
          variant="secondary"
          class="channel-sort-direction"
          :aria-label="sort.sort_direction === 'asc' ? 'ترتیب صعودی؛ تغییر به نزولی' : 'ترتیب نزولی؛ تغییر به صعودی'"
          @click="sort.sort_direction = sort.sort_direction === 'asc' ? 'desc' : 'asc'"
        >
          <BaseIcon :name="sort.sort_direction === 'asc' ? 'arrow-up-01' : 'arrow-down-01'" />{{ sort.sort_direction === 'asc' ? 'صعودی' : 'نزولی' }}
        </BaseButton>
      </div>
      <div
        class="channel-list-caption"
        aria-live="polite"
      >
        <span>{{ list.loading ? 'در حال دریافت شبکه‌ها…' : list.meta ? `${number(list.meta.total)} شبکه${filters.q ? ' مطابق جست‌وجو' : ' در آرشیو'}` : 'فهرست شبکه‌ها' }}</span>
        <span><BaseIcon name="info-circle" />مرتب‌سازی روی ردیف‌های همین صفحه اعمال می‌شود.</span>
      </div>
      <StreamingChannelListSkeleton v-if="list.loading" />
      <BaseErrorState
        v-else-if="list.error"
        :message="list.error"
        :retryable="list.status !== 403"
        @retry="load()"
      />
      <template v-else>
        <BaseEmptyState
          v-if="!visible.length"
          icon="video-play"
          :filtered="filtered"
          :title="filtered ? 'شبکه‌ای پیدا نشد' : 'هنوز شبکه‌ای ثبت نشده است'"
          :description="filtered ? 'عبارت دیگری را جست‌وجو کنید یا به فهرست برگردید.' : allowed('create') ? 'با دکمه افزودن شبکه، اولین شبکه پخش را ثبت کنید.' : 'شبکه‌های ثبت‌شده در این بخش نمایش داده می‌شوند.'"
        >
          <BaseButton
            v-if="filtered"
            variant="secondary"
            @click="reset"
          >
            بازگشت به همه شبکه‌ها
          </BaseButton>
        </BaseEmptyState>
        <template v-else>
          <div
            class="table-scroll channel-table-scroll"
            role="region"
            tabindex="0"
            aria-label="جدول شبکه‌های پخش"
          >
            <table class="posts-table channel-table">
              <caption class="sr-only">
                شبکه‌های پخش؛ مرتب‌سازی ستون‌ها فقط روی همین صفحه انجام می‌شود.
              </caption>
              <thead>
                <tr>
                  <BaseSortHeader
                    field="name"
                    label="نام شبکه"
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
                  v-for="channel in visible"
                  :key="channel.id"
                >
                  <th scope="row">
                    <div class="channel-identity">
                      <RouterLink
                        v-if="allowed('show')"
                        :to="destination(channel)"
                      >
                        <bdi>{{ channel.name }}</bdi>
                      </RouterLink>
                      <strong v-else><bdi>{{ channel.name }}</bdi></strong>
                      <small>شناسه <bdi dir="ltr">#{{ channel.id }}</bdi></small>
                    </div>
                  </th>
                  <td>
                    <div class="channel-slug">
                      <bdi dir="auto">{{ channel.slug }}</bdi><BaseCopyButton
                        :value="channel.slug"
                        label="نامک شبکه"
                      />
                    </div>
                  </td>
                  <td><span class="channel-count">{{ number(channel.post_count) }}<small>پست</small></span></td>
                  <td><time :datetime="channel.created_at || undefined">{{ formatApiDateTime(channel.created_at) }}</time></td>
                  <td><time :datetime="channel.updated_at || undefined">{{ formatApiDateTime(channel.updated_at) }}</time></td>
                  <td>
                    <RouterLink
                      v-if="allowed('show')"
                      :to="destination(channel)"
                      class="channel-edit-link"
                      :aria-label="`${editable ? 'ویرایش' : 'مشاهده'} شبکه ${channel.name}`"
                    >
                      <BaseIcon :name="editable ? 'edit' : 'eye'" />{{ editable ? 'ویرایش' : 'مشاهده' }}
                    </RouterLink><span
                      v-else
                      class="channel-no-action"
                    >—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="channel-mobile-cards">
            <article
              v-for="channel in visible"
              :key="channel.id"
              class="channel-mobile-card"
            >
              <header>
                <div><h3><bdi>{{ channel.name }}</bdi></h3><small>شناسه <bdi dir="ltr">#{{ channel.id }}</bdi></small></div><span class="channel-count">{{ number(channel.post_count) }}<small>پست</small></span>
              </header>
              <div class="channel-slug">
                <bdi dir="auto">{{ channel.slug }}</bdi><BaseCopyButton
                  :value="channel.slug"
                  label="نامک شبکه"
                />
              </div>
              <dl><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(channel.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(channel.updated_at) }}</dd></div></dl>
              <RouterLink
                v-if="allowed('show')"
                :to="destination(channel)"
                class="base-button base-button--secondary"
              >
                <BaseIcon :name="editable ? 'edit' : 'eye'" />{{ editable ? 'ویرایش شبکه' : 'مشاهده شبکه' }}
              </RouterLink>
            </article>
          </div>
        </template>
        <AdminPagination
          v-if="list.meta"
          :meta="list.meta"
          label="صفحه‌بندی شبکه‌ها"
          @page="load"
        />
      </template>
    </BaseCard>
    <BaseCreateFab
      v-if="allowed('create')"
      label="افزودن شبکه"
      :to="{ name: 'streaming-channel-create' }"
    />
  </div>
</template>
