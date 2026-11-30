<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseFormField from '../components/base/BaseFormField.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import BaseSkeleton from '../components/base/BaseSkeleton.vue'
import DashboardMetricCard from '../components/dashboard/DashboardMetricCard.vue'
import AdminPagination from '../components/admins/AdminPagination.vue'
import PageFooterActions from '../components/page-footers/PageFooterActions.vue'
import PageFootersSkeleton from '../components/page-footers/PageFootersSkeleton.vue'
import { usePageFooters } from '../composables/usePageFooters.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { footerStatuses, footerMatchTypes, footerPageSizes, footerNumber as number, footerStatusLabel, footerMatchLabel, normalizeFooterPath, footerExcerpt } from '../utils/pageFooters.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/posts.css'
import '../styles/page-footers.css'

const { list, filters, filtered, returnQuery, allowed, load, apply, reset, deleting, deleteTarget, deleteError, openDelete, cancelDelete, remove } = usePageFooters(useRoute(), useRouter())
const advanced = reactive({ target_url: filters.value.target_url, match_type: filters.value.match_type }), targetError = ref('')
watch(() => [filters.value.target_url, filters.value.match_type], ([target, match]) => {
  advanced.target_url = target
  advanced.match_type = match
  targetError.value = ''
})
usePageLoading(() => list.loading)
const metrics = computed(() => !list.meta ? [] : [
  { title: filtered.value ? 'نتایج فیلترشده' : 'کل پاورقی‌ها', value: number(list.meta.total), icon: 'document-text-bulk', accent: 'var(--primary)', caption: filtered.value ? 'تمام نتایج مطابق فیلترهای فعلی' : 'تمام پاورقی‌های ثبت‌شده' },
  { title: 'منتشرشده در این صفحه', value: number(list.data.filter(item => item.status === 'published').length), icon: 'shield-tick-bulk', accent: 'var(--success)', caption: 'از ردیف‌های همین صفحهٔ فهرست' },
  { title: 'پیش‌نویس در این صفحه', value: number(list.data.filter(item => item.status === 'draft').length), icon: 'document-text-bulk', accent: 'var(--amber)', caption: 'از ردیف‌های همین صفحهٔ فهرست' },
  { title: 'مسیرهای این صفحه', value: number(list.data.reduce((sum, item) => sum + item.targets_count, 0)), icon: 'link', accent: 'var(--cyan)', caption: 'مجموع مسیرهای ردیف‌های همین صفحه' },
])
const statuses = [{ value: '', label: 'همه وضعیت‌ها' }, ...footerStatuses], matches = [{ value: '', label: 'همه محدوده‌ها' }, ...footerMatchTypes]
const editLink = item => ({ name: 'page-footer-edit', params: { pageFooterId: String(item.id) }, query: returnQuery.value })
const rows = computed(() => list.data.map(item => ({ ...item, excerpt: item.description || footerExcerpt(item.content) })))
function applyTargets() {
  try { const path = advanced.target_url.trim() ? normalizeFooterPath(advanced.target_url) : ''; targetError.value = ''; apply({ target_url: path, match_type: advanced.match_type }) }
  catch (error) { targetError.value = error.message }
}
function clear() { advanced.target_url = ''; advanced.match_type = ''; targetError.value = ''; reset() }
</script>
<template>
  <div class="footers-page">
    <section
      v-if="list.loading || list.meta"
      class="footer-metrics"
      aria-label="نمای کلی پاورقی‌ها"
      :aria-busy="list.loading"
    >
      <div class="metrics-grid">
        <template v-if="list.loading">
          <BaseSkeleton
            v-for="n in 4"
            :key="n"
            style="height: 162px"
          />
        </template><DashboardMetricCard
          v-for="metric in metrics"
          v-else
          :key="metric.title"
          :metric="metric"
        />
      </div>
    </section>
    <BaseCard class="posts-library footer-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="document-text" /></span><div><h2>پاورقی‌های سایت</h2><p>متن پایین صفحه‌ها و مسیرهای نمایش آن را مدیریت کنید.</p></div>
        </div><BaseRefreshButton
          :loading="list.loading"
          label="تازه‌سازی پاورقی‌ها"
          @click="load"
        />
      </header>
      <div class="footer-toolbar">
        <BaseListingSearch
          :model-value="filters.search"
          label="جست‌وجوی پاورقی"
          placeholder="عنوان، متن یا مسیر نمایش…"
          :maxlength="255"
          @search="apply({ search: $event })"
        />
        <BaseFormField
          v-slot="{ control }"
          label="وضعیت انتشار"
        >
          <BaseSelect
            v-bind="control"
            :model-value="filters.status"
            :options="statuses"
            @update:model-value="apply({ status: $event })"
          />
        </BaseFormField>
        <BaseFormField
          v-slot="{ control }"
          label="تعداد نمایش"
        >
          <BaseSelect
            v-bind="control"
            :model-value="filters.per_page"
            :options="footerPageSizes"
            @update:model-value="apply({ per_page: $event })"
          />
        </BaseFormField>
      </div>
      <form
        class="footer-target-filter"
        novalidate
        @submit.prevent="applyTargets"
      >
        <BaseFormField
          v-slot="{ control }"
          label="مسیر ثبت‌شده"
          :error="targetError"
          hint="پاورقی‌هایی که این مسیر دقیقاً در آن‌ها ثبت شده است."
        >
          <input
            v-bind="control"
            v-model="advanced.target_url"
            dir="ltr"
            placeholder="/privacy-policy"
            autocomplete="off"
            @input="targetError = ''"
          />
        </BaseFormField>
        <BaseFormField
          v-slot="{ control }"
          label="محدوده نمایش"
        >
          <BaseSelect
            v-bind="control"
            v-model="advanced.match_type"
            :options="matches"
          />
        </BaseFormField>
        <BaseButton
          variant="secondary"
          type="submit"
        >
          <BaseIcon name="setting-2" />اعمال فیلتر مسیر
        </BaseButton>
      </form>
      <div class="footer-list-caption">
        <p role="status">
          {{ list.loading ? 'در حال دریافت پاورقی‌ها…' : list.meta ? `${number(list.meta.total)} پاورقی${filtered ? ' مطابق فیلترها' : ' ثبت شده است'}` : 'فهرست پاورقی‌ها' }}<span>ترتیب نمایش: عدد کوچک‌تر در ابتدا</span>
        </p><button
          v-if="filtered"
          type="button"
          @click="clear"
        >
          <BaseIcon name="close-circle" />پاک کردن فیلترها
        </button>
      </div>
      <PageFootersSkeleton
        v-if="list.loading"
        region
      />
      <BaseErrorState
        v-else-if="list.error"
        :message="list.error"
        :retryable="list.status !== 403"
        @retry="load"
      />
      <template v-else>
        <BaseEmptyState
          v-if="!list.data.length"
          icon="document-text-bulk"
          :filtered="filtered"
          :title="filtered ? 'پاورقی‌ای پیدا نشد' : 'هنوز پاورقی‌ای ثبت نشده است'"
          :description="filtered ? 'جست‌وجو یا فیلترها را تغییر دهید و دوباره بررسی کنید.' : allowed('create') ? 'با دکمه افزودن پاورقی، متن و محل نمایش اولین پاورقی را مشخص کنید.' : 'پاورقی‌های ثبت‌شده در این بخش نمایش داده می‌شوند.'"
        >
          <BaseButton
            v-if="filtered"
            variant="secondary"
            @click="clear"
          >
            نمایش همه پاورقی‌ها
          </BaseButton>
        </BaseEmptyState>
        <template v-else>
          <div
            class="table-scroll footer-table-scroll"
            role="region"
            tabindex="0"
            aria-label="جدول پاورقی‌ها"
          >
            <table class="posts-table footer-table">
              <caption class="sr-only">
                پاورقی‌ها به ترتیب نمایش، سپس آخرین ویرایش و عنوان
              </caption><thead>
                <tr>
                  <th scope="col">
                    پاورقی
                  </th><th scope="col">
                    مسیرهای نمایش
                  </th><th scope="col">
                    وضعیت
                  </th><th scope="col">
                    ترتیب
                  </th><th scope="col">
                    آخرین ویرایش
                  </th><th scope="col">
                    عملیات
                  </th>
                </tr>
              </thead><tbody>
                <tr
                  v-for="item in rows"
                  :key="item.id"
                >
                  <th scope="row">
                    <div class="footer-identity">
                      <RouterLink
                        v-if="allowed('show')"
                        :to="editLink(item)"
                      >
                        {{ item.title }}
                      </RouterLink><strong v-else>{{ item.title }}</strong><p v-if="item.excerpt">
                        {{ item.excerpt }}
                      </p><small>شناسه <bdi dir="ltr">#{{ item.id }}</bdi></small>
                    </div>
                  </th><td>
                    <div class="footer-target-list">
                      <div
                        v-for="target in item.targets.slice(0, 2)"
                        :key="target.id"
                      >
                        <bdi dir="ltr">{{ target.url }}</bdi><small>{{ footerMatchLabel(target) }}</small><BaseCopyButton
                          :value="target.url"
                          label="مسیر نمایش"
                        />
                      </div><details v-if="item.targets.length > 2">
                        <summary>{{ number(item.targets.length - 2) }} مسیر دیگر</summary><div
                          v-for="target in item.targets.slice(2)"
                          :key="target.id"
                        >
                          <bdi dir="ltr">{{ target.url }}</bdi><small>{{ footerMatchLabel(target) }}</small><BaseCopyButton
                            :value="target.url"
                            label="مسیر نمایش"
                          />
                        </div>
                      </details>
                    </div>
                  </td><td>
                    <span
                      class="footer-status"
                      :class="{ 'is-published': item.status === 'published' }"
                    >{{ footerStatusLabel(item.status) }}</span>
                  </td><td><span class="footer-sort-number">{{ number(item.sort_order) }}</span></td><td><time :datetime="item.updated_at || undefined">{{ formatApiDateTime(item.updated_at) }}</time></td><td>
                    <PageFooterActions
                      :item="item"
                      :query="returnQuery"
                      :show="allowed('show')"
                      :update="allowed('update')"
                      :remove="allowed('delete')"
                      :disabled="deleting"
                      @delete="openDelete"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="footer-mobile-cards">
            <article
              v-for="item in rows"
              :key="item.id"
            >
              <header>
                <div class="footer-identity">
                  <RouterLink
                    v-if="allowed('show')"
                    :to="editLink(item)"
                  >
                    {{ item.title }}
                  </RouterLink><strong v-else>{{ item.title }}</strong><small>شناسه <bdi dir="ltr">#{{ item.id }}</bdi></small>
                </div><span
                  class="footer-status"
                  :class="{ 'is-published': item.status === 'published' }"
                >{{ footerStatusLabel(item.status) }}</span>
              </header><p
                v-if="item.excerpt"
                class="footer-description"
              >
                {{ item.excerpt }}
              </p><div class="footer-target-list">
                <details>
                  <summary>{{ number(item.targets_count) }} مسیر نمایش</summary><div
                    v-for="target in item.targets"
                    :key="target.id"
                  >
                    <bdi dir="ltr">{{ target.url }}</bdi><small>{{ footerMatchLabel(target) }}</small><BaseCopyButton
                      :value="target.url"
                      label="مسیر نمایش"
                    />
                  </div>
                </details>
              </div><dl><div><dt>ترتیب نمایش</dt><dd>{{ number(item.sort_order) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(item.updated_at) }}</dd></div></dl><PageFooterActions
                :item="item"
                :query="returnQuery"
                :show="allowed('show')"
                :update="allowed('update')"
                :remove="allowed('delete')"
                :disabled="deleting"
                @delete="openDelete"
              />
            </article>
          </div>
        </template>
        <AdminPagination
          v-if="list.meta?.total"
          :meta="list.meta"
          label="صفحه‌بندی پاورقی‌ها"
          @page="apply({ page: $event }, false)"
        />
      </template>
    </BaseCard>
    <BaseCreateFab
      v-if="allowed('create')"
      label="افزودن پاورقی"
      :to="{ name: 'page-footer-create', query: returnQuery }"
    />
    <BaseConfirmDialog
      :open="Boolean(deleteTarget)"
      :pending="deleting"
      dialog-class="footer-delete-dialog"
      danger
      title="حذف پاورقی؟"
      :description="`پاورقی «${deleteTarget?.title || ''}» و تمام مسیرهای نمایش آن حذف می‌شوند. این عملیات قابل بازگشت نیست.`"
      confirm-label="حذف پاورقی"
      @confirm="remove"
      @cancel="cancelDelete"
    >
      <p
        v-if="deleteError"
        class="field-error"
        role="alert"
      >
        {{ deleteError }}
      </p>
    </BaseConfirmDialog>
  </div>
</template>
