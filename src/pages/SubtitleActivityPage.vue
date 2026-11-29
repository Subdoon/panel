<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminPagination from '../components/admins/AdminPagination.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseCard from '../components/base/BaseCard.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseFormField from '../components/base/BaseFormField.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseSkeleton from '../components/base/BaseSkeleton.vue'
import { useAdminRegion } from '../composables/useAdminRegion.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { adminPermissions } from '../services/adminSession.js'
import { readSubtitleActivity, subtitleActivityMeta } from '../services/subtitleActivity.js'
import { formatDashboardNumber as number, languageLabels, postTypeLabels } from '../utils/dashboard.js'
import { formatApiDateTime } from '../utils/dates.js'
import { canAccess } from '../utils/permissions.js'
import { postTypes } from '../utils/posts.js'
import { activityDefaults, activityFilters, activityQuery, activityTypes } from '../utils/subtitleActivity.js'
import '../styles/posts.css'
import '../styles/management.css'

const route = useRoute(), router = useRouter()
const applied = computed(() => activityFilters(route.query))
const draft = ref({}), errors = ref({})
const canRead = () => canAccess(adminPermissions.value, subtitleActivityMeta.requiredPermission)
const valid = computed(() => !Object.keys(applied.value.errors).length)
const { state, load } = useAdminRegion(signal => readSubtitleActivity(applied.value.values, signal), () => valid.value && canRead())
usePageLoading(() => state.loading)
watch([applied, canRead], () => {
  draft.value = { ...applied.value.values }
  errors.value = applied.value.errors
  load()
}, { immediate: true })
const types = [{ value: '', label: 'همهٔ رویدادها' }, ...Object.entries(activityTypes).map(([value, label]) => ({ value, label }))]
const titles = [{ value: '', label: 'همهٔ آثار' }, ...postTypes]
const numberFields = [{ key: 'post_id', label: 'شناسهٔ اثر' }, { key: 'season_number', label: 'شمارهٔ فصل' }, { key: 'episode_number', label: 'شمارهٔ قسمت' }]
function setPostType(value) {
  draft.value.post_type = value
  if (value === 'movie') { draft.value.season_number = ''; draft.value.episode_number = '' }
}
function navigate(values) {
  const query = activityQuery(values)
  if (router.resolve({ name: 'subtitle-activity', query }).fullPath === route.fullPath) load()
  else router.push({ name: 'subtitle-activity', query })
}
function apply() {
  const result = activityFilters({ ...draft.value, page: '1' })
  errors.value = result.errors
  if (!Object.keys(errors.value).length) navigate(result.values)
}
function reset() { draft.value = { ...activityDefaults }; errors.value = {}; navigate(draft.value) }
function changePage(page) { navigate({ ...applied.value.values, page: String(page) }) }
</script>
<template>
  <div class="activity-page">
    <BaseCard class="activity-filters">
      <form
        novalidate
        @submit.prevent="apply"
      >
        <div class="activity-grid">
          <BaseFormField
            v-slot="{ control }"
            label="عنوان اثر"
            :error="errors.q"
          >
            <input
              v-bind="control"
              v-model="draft.q"
              type="search"
              dir="auto"
              maxlength="160"
              placeholder="عنوان فارسی یا اصلی"
            />
          </BaseFormField>
          <BaseFormField
            v-slot="{ control }"
            label="نوع رویداد"
            :error="errors.type"
          >
            <BaseSelect
              v-bind="control"
              v-model="draft.type"
              :options="types"
            />
          </BaseFormField>
          <BaseFormField
            v-slot="{ control }"
            label="نوع اثر"
            :error="errors.post_type"
          >
            <BaseSelect
              v-bind="control"
              :model-value="draft.post_type"
              :options="titles"
              @update:model-value="setPostType"
            />
          </BaseFormField>
          <BaseFormField
            v-for="field in numberFields"
            :key="field.key"
            v-slot="{ control }"
            :label="field.label"
            :error="errors[field.key]"
          >
            <input
              v-bind="control"
              v-model="draft[field.key]"
              dir="ltr"
              inputmode="numeric"
              :disabled="field.key !== 'post_id' && draft.post_type === 'movie'"
            />
          </BaseFormField>
        </div>
        <div class="activity-actions">
          <BaseButton type="submit">
            اعمال فیلترها
          </BaseButton>
          <BaseButton
            variant="secondary"
            @click="reset"
          >
            پاک کردن فیلترها
          </BaseButton>
        </div>
      </form>
    </BaseCard>
    <BaseCard class="posts-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="chart-2" /></span>
          <div><h2>رویدادهای بازدید و دانلود</h2><p>بازدیدها از زمان آغاز ثبت جزئیات رویداد نمایش داده می‌شوند.</p></div>
        </div>
        <BaseRefreshButton
          :loading="state.loading"
          :disabled="!valid"
          label="به‌روزرسانی گزارش"
          @click="load"
        />
      </header>
      <BaseErrorState
        v-if="!valid"
        :message="errors.page || 'فیلترهای نشانی صفحه معتبر نیستند. فیلترها را اصلاح یا پاک کنید.'"
      />
      <div
        v-else-if="state.loading"
        class="activity-loading"
        role="status"
        aria-label="در حال دریافت رویدادها"
      >
        <BaseSkeleton
          v-for="n in 5"
          :key="n"
        />
      </div>
      <BaseErrorState
        v-else-if="state.error"
        :message="state.error"
        :retryable="state.status !== 403"
        @retry="load"
      />
      <template v-else-if="state.meta">
        <div
          v-if="state.data.length"
          class="table-scroll"
          role="region"
          aria-label="جدول رویدادها"
          tabindex="0"
        >
          <table class="posts-table activity-table">
            <thead>
              <tr>
                <th scope="col">
                  اثر
                </th><th scope="col">
                  رویداد
                </th><th scope="col">
                  فصل
                </th><th scope="col">
                  قسمت
                </th><th scope="col">
                  زبان زیرنویس
                </th><th scope="col">
                  زمان به وقت تهران
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in state.data"
                :key="row.type + row.event_id"
              >
                <th scope="row">
                  <strong><bdi>{{ row.title_fa || row.title }}</bdi></strong><small>{{ postTypeLabels[row.post_type] }} · شناسهٔ <bdi dir="ltr">{{ row.post_id }}</bdi></small>
                </th>
                <td><span class="activity-kind"><BaseIcon :name="row.type === 'viewed' ? 'eye' : 'document-download'" />{{ activityTypes[row.type] }}</span></td>
                <td>{{ row.season_number === null ? '—' : number(row.season_number) }}</td>
                <td>{{ row.episode_number === null ? '—' : number(row.episode_number) }}</td>
                <td>{{ languageLabels[row.language] ?? '—' }}</td>
                <td><time :datetime="row.occurred_at"><bdi>{{ formatApiDateTime(row.occurred_at) }}</bdi></time></td>
              </tr>
            </tbody>
          </table>
        </div>
        <BaseEmptyState
          v-else
          title="رویدادی پیدا نشد"
          description="برای این صفحه و فیلترهای انتخاب‌شده رویدادی ثبت نشده است."
          compact
        />
        <AdminPagination
          v-if="state.meta.total || state.meta.current_page > 1"
          :meta="state.meta"
          label="صفحه‌بندی رویدادها"
          @page="changePage"
        />
      </template>
    </BaseCard>
  </div>
</template>
<style scoped>
.activity-page { display: grid; min-width: 0; gap: 20px; }
.activity-filters { padding: 20px; }
.activity-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.activity-actions, .activity-kind { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.activity-actions { margin-block-start: 18px; }
.activity-table tbody th { width: 30%; overflow-wrap: anywhere; }
.activity-table th small { display: block; margin-block-start: 4px; color: var(--muted); font-weight: 400; }
.activity-kind .iconsax-icon { width: 16px; height: 16px; color: var(--primary); }
.activity-loading { display: grid; gap: 12px; padding: 16px; }
.activity-loading > * { height: 52px; }
@media (max-width: 700px) { .activity-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 420px) { .activity-filters { padding: 14px; } }
</style>
