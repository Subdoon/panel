<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import BaseSortHeader from '../components/base/BaseSortHeader.vue'
import BaseKebabMenu from '../components/base/BaseKebabMenu.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import DashboardMetricCard from '../components/dashboard/DashboardMetricCard.vue'
import AdminMetricsSkeleton from '../components/admins/AdminMetricsSkeleton.vue'
import AdminDialog from '../components/admins/AdminDialog.vue'
import AdminIdentity from '../components/admins/AdminIdentity.vue'
import AdminsLoading from '../components/admins/AdminsLoading.vue'
import AdminEditorDialog from '../components/admins/AdminEditorDialog.vue'
import AdminPermissionsDialog from '../components/admins/AdminPermissionsDialog.vue'
import AdminPagination from '../components/admins/AdminPagination.vue'
import { useAdmins, canManageTarget } from '../composables/useAdmins.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { adminProfile } from '../services/adminSession.js'
import { formatApiDateTime } from '../utils/dates.js'
import { toPersianDigits } from '../utils/digits.js'
import '../styles/posts.css'
import '../styles/management.css'
import '../styles/admins.css'

const router = useRouter()
const { list, stats, loadList, loadStats, filters, page, perPage, rows, changePage, sort, resetFilters, refresh, statusTarget, statusPending, changeStatus, can } = useAdmins(useRoute(), router)
usePageLoading(() => list.loading || stats.loading)
const editorOpen = ref(false), editorMode = ref('create'), editing = ref(null), details = ref(null), permissionsAdmin = ref(null), assignmentKind = ref('permissions')
const own = admin => String(admin.id) === String(adminProfile.value?.id)
const canReadPermissions = admin => can('assigned') || Array.isArray(admin.permissions)
const metrics = computed(() => stats.data ? [
  { key: 'total_records', title: 'اعضای تیم مدیریت', caption: 'تمام حساب‌های مدیریتی', icon: 'user-bulk', accent: 'var(--primary)' },
  { key: 'current_month_records', title: 'مدیرهای جدید این ماه', caption: 'ماه میلادی جاری · تغییر نسبت به ماه قبل', icon: 'calendar-bulk', accent: 'var(--success)', change: `${Number(Math.abs(stats.data.current_month_growth_percent)).toLocaleString('fa-IR')}٪`, positive: stats.data.current_month_growth_percent === 0 ? null : stats.data.current_month_growth_percent > 0 },
  { key: 'previous_month_records', title: 'مدیرهای ماه گذشته', caption: 'ایجادشده در ماه میلادی گذشته', icon: 'clock-bulk', accent: 'var(--amber)' },
].map(item => ({ ...item, value: toPersianDigits(stats.data[item.key]), unit: 'مدیر' })) : [])
function edit(mode, admin = null) { if (!can(mode === 'edit' ? 'update' : mode) || statusPending.value) return; editorMode.value = mode; editing.value = admin; editorOpen.value = true }
function menu(admin) { return [
  { id: 'details', label: 'مشاهدهٔ مشخصات', icon: 'eye' },
  can('update') && canManageTarget(admin) && { id: 'edit', label: 'ویرایش اطلاعات', icon: 'edit' },
  can('password') && canManageTarget(admin) && { id: 'password', label: 'تغییر رمز عبور', icon: 'lock' },
  Array.isArray(admin.roles) && { id: 'roles', label: 'نقش‌های مدیر', icon: 'user' },
  canReadPermissions(admin) && { id: 'permissions', label: 'مدیریت دسترسی‌ها', icon: 'shield-tick' },
  can('status') && canManageTarget(admin) && { id: 'status', label: admin.is_active ? 'غیرفعال‌کردن حساب' : 'فعال‌کردن حساب', icon: admin.is_active ? 'close-circle' : 'tick-circle', tone: admin.is_active ? 'danger' : undefined, disabled: statusPending.value },
].filter(Boolean) }
function action(admin, key) {
  if (statusPending.value) return
  if (key === 'details') details.value = admin
  else if (['edit', 'password'].includes(key)) edit(key, admin)
  else if (key === 'roles' || (key === 'permissions' && canReadPermissions(admin))) {
    assignmentKind.value = key
    permissionsAdmin.value = admin
  }
  else if (key === 'status' && can('status')) statusTarget.value = admin
}
</script>
<template>
  <div class="admins-page">
    <section
      v-if="can('stats')"
      class="admins-overview"
      aria-label="آمار مدیرها"
      :aria-busy="stats.loading"
    >
      <AdminMetricsSkeleton
        v-if="stats.loading"
      />
      <BaseErrorState
        v-else-if="stats.error"
        :message="stats.error"
        :retryable="stats.status !== 403"
        @retry="loadStats"
      />
      <div
        v-else
        class="metrics-grid"
      >
        <DashboardMetricCard
          v-for="metric in metrics"
          :key="metric.key"
          :metric="metric"
        />
      </div>
    </section>
    <BaseCard class="posts-library admins-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="user" /></span><div><h2>تیم مدیریت</h2><p>حساب‌های مدیریتی، نقش‌ها و مجوزهای مستقیم</p></div>
        </div><BaseRefreshButton
          label="به‌روزرسانی مدیرها"
          :loading="list.loading || stats.loading"
          :disabled="statusPending"
          @click="refresh"
        />
      </header>
      <div class="posts-toolbar">
        <BaseListingSearch
          :model-value="filters.search"
          label="جست‌وجوی نام، ایمیل یا شناسه در این صفحه"
          :maxlength="255"
          @search="filters.search = $event"
        /><div class="posts-status-select">
          <label for="admins-status">وضعیت حساب در این صفحه</label><BaseSelect
            id="admins-status"
            v-model="filters.status"
            :options="[{ value: '', label: 'همهٔ وضعیت‌ها' }, { value: 'active', label: 'حساب‌های فعال' }, { value: 'inactive', label: 'حساب‌های غیرفعال' }]"
          />
        </div>
      </div>
      <div class="posts-results-bar">
        <p aria-live="polite">
          {{ list.loading ? 'در حال دریافت مدیرها…' : list.error ? 'فهرست مدیرها' : `${toPersianDigits(rows.length)} مدیر در صفحهٔ ${toPersianDigits(page)}` }}
        </p><div class="admins-sort-controls">
          <span class="posts-order">جست‌وجو و ترتیب روی صفحهٔ جاری</span><BaseSelect
            v-model="filters.sort_by"
            aria-label="مرتب‌سازی مدیرهای این صفحه"
            :options="[{ value: 'name', label: 'نام مدیر' }, { value: 'email', label: 'ایمیل' }, { value: 'is_active', label: 'وضعیت' }, { value: 'permissions', label: 'تعداد دسترسی‌ها' }, { value: 'created_at', label: 'تاریخ عضویت' }]"
          /><button
            type="button"
            class="management-icon-button"
            :aria-label="filters.sort_direction === 'asc' ? 'تغییر ترتیب به نزولی' : 'تغییر ترتیب به صعودی'"
            @click="filters.sort_direction = filters.sort_direction === 'asc' ? 'desc' : 'asc'"
          >
            <BaseIcon :name="filters.sort_direction === 'asc' ? 'arrow-up-01' : 'arrow-down-01'" />
          </button>
        </div>
      </div>
      <AdminsLoading v-if="list.loading" />
      <BaseErrorState
        v-else-if="list.error"
        :message="list.error"
        :retryable="list.status !== 403"
        @retry="loadList"
      />
      <BaseEmptyState
        v-else-if="!rows.length"
        icon="user"
        :filtered="Boolean(filters.search || filters.status)"
        :title="filters.search || filters.status ? 'مدیری با این مشخصات در این صفحه نیست' : 'مدیری در این صفحه نیست'"
        description="صفحه یا شرایط جست‌وجو را تغییر دهید، یا یک حساب مدیریتی ایجاد کنید."
      >
        <BaseButton
          v-if="filters.search || filters.status"
          variant="secondary"
          @click="resetFilters"
        >
          پاک کردن فیلترها
        </BaseButton><BaseButton
          v-else-if="page > 1"
          variant="secondary"
          @click="changePage(1)"
        >
          بازگشت به صفحهٔ اول
        </BaseButton>
      </BaseEmptyState>
      <div
        v-else
        class="table-scroll"
        tabindex="0"
        role="region"
        aria-label="جدول مدیرها"
      >
        <table class="posts-table admins-table">
          <caption class="sr-only">
            فهرست مدیرها و دسترسی به عملیات هر حساب
          </caption><thead>
            <tr>
              <BaseSortHeader
                field="name"
                label="مدیر"
                :sort="filters"
                @sort="sort"
              /><BaseSortHeader
                field="is_active"
                label="وضعیت"
                :sort="filters"
                @sort="sort"
              /><BaseSortHeader
                field="permissions"
                label="دسترسی‌ها"
                :sort="filters"
                @sort="sort"
              /><BaseSortHeader
                field="roles"
                label="نقش‌ها"
                :sort="filters"
                @sort="sort"
              /><BaseSortHeader
                field="created_at"
                label="تاریخ عضویت"
                :sort="filters"
                @sort="sort"
              /><th scope="col">
                <span class="sr-only">عملیات مدیر</span>
              </th>
            </tr>
          </thead><tbody>
            <tr
              v-for="admin in rows"
              :key="admin.id"
            >
              <th scope="row">
                <button
                  type="button"
                  class="admin-identity-button"
                  :aria-label="`مشخصات ${admin.name}`"
                  @click="details = admin"
                >
                  <AdminIdentity
                    :admin="admin"
                    compact
                  />
                </button><span
                  v-if="own(admin)"
                  class="admin-self-tag"
                >حساب شما</span>
              </th><td>
                <span
                  class="admin-status"
                  :class="{ 'is-inactive': !admin.is_active }"
                ><i />{{ admin.is_active ? 'فعال' : 'غیرفعال' }}</span>
              </td><td>
                <button
                  v-if="canReadPermissions(admin)"
                  type="button"
                  class="admins-permission-link"
                  @click="action(admin, 'permissions')"
                >
                  <BaseIcon name="shield-tick" />{{ admin.permissions ? `${toPersianDigits(admin.permissions.length)} دسترسی` : 'مشاهدهٔ دسترسی‌ها' }}
                </button><span v-else>{{ admin.permissions ? `${toPersianDigits(admin.permissions.length)} دسترسی` : '—' }}</span>
              </td><td>{{ admin.roles?.map(role => role.name).join('، ') || '—' }}</td><td>
                <time
                  :datetime="admin.created_at || undefined"
                  :title="formatApiDateTime(admin.created_at)"
                >{{ formatApiDateTime(admin.created_at) }}</time>
              </td><td>
                <div class="management-actions">
                  <BaseKebabMenu
                    :label="`عملیات ${admin.name}`"
                    :items="menu(admin)"
                    @select="action(admin, $event)"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div
        v-if="list.meta && !list.loading && !list.error"
        class="admins-list-footer"
      >
        <div class="admins-page-size">
          <label for="admins-per-page">تعداد در صفحه</label><BaseSelect
            id="admins-per-page"
            :model-value="perPage"
            :options="[15, 30, 50, 100].map(value => ({ value, label: toPersianDigits(value) }))"
            @update:model-value="changePage(1, $event)"
          />
        </div><AdminPagination
          :meta="list.meta"
          label="صفحه‌بندی مدیرها"
          @page="changePage"
        />
      </div>
    </BaseCard>
    <BaseCreateFab
      v-if="can('create')"
      label="افزودن مدیر"
      :disabled="statusPending"
      @click="edit('create')"
    />
    <AdminEditorDialog
      :open="editorOpen"
      :admin="editing"
      :mode="editorMode"
      @close="editorOpen = false"
      @saved="refresh"
    />
    <AdminPermissionsDialog
      :open="Boolean(permissionsAdmin)"
      :admin="permissionsAdmin"
      :kind="assignmentKind"
      @close="permissionsAdmin = null"
      @saved="refresh"
    />
    <AdminDialog
      :open="Boolean(details)"
      title="مشخصات مدیر"
      @close="details = null"
    >
      <template v-if="details">
        <AdminIdentity :admin="details" /><dl class="admins-detail-grid">
          <div>
            <dt>شناسه مدیر</dt><dd>
              <bdi dir="ltr">#{{ details.id }}</bdi><BaseCopyButton
                :value="String(details.id)"
                label="شناسه مدیر"
              />
            </dd>
          </div><div>
            <dt>ایمیل ورود</dt><dd>
              <bdi dir="ltr">{{ details.email }}</bdi><BaseCopyButton
                :value="details.email"
                label="ایمیل مدیر"
              />
            </dd>
          </div><div><dt>نقش‌ها</dt><dd>{{ details.roles?.map(role => role.name).join('، ') || '—' }}</dd></div><div><dt>مجوزهای مؤثر</dt><dd>{{ details.effective_permissions?.map(grant => grant.description || grant.name).join('، ') || '—' }}</dd></div><div><dt>دسترسی‌های مستقیم</dt><dd>{{ details.permissions ? `${toPersianDigits(details.permissions.length)} دسترسی` : 'دریافت نشده' }}</dd></div><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(details.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(details.updated_at) }}</dd></div>
        </dl><p class="admins-help">
          اطلاعات مطابق آخرین دریافت فهرست مدیرها است.
        </p>
      </template>
    </AdminDialog>
    <BaseConfirmDialog
      :open="Boolean(statusTarget)"
      :pending="statusPending"
      :title="statusTarget?.is_active ? 'غیرفعال‌کردن حساب مدیر' : 'فعال‌کردن حساب مدیر'"
      :description="`حساب «${statusTarget?.name || ''}» ${statusTarget?.is_active ? 'غیرفعال شود؟ دسترسی ورود این مدیر متوقف می‌شود.' : 'فعال شود؟ این مدیر دوباره می‌تواند وارد پنل شود.'}${statusTarget && own(statusTarget) && statusTarget.is_active ? ' این حساب متعلق به شما است و با تأیید از پنل خارج می‌شوید.' : ''}`"
      :confirm-label="statusTarget?.is_active ? 'غیرفعال‌کردن حساب' : 'فعال‌کردن حساب'"
      @confirm="changeStatus"
      @cancel="statusTarget = null"
    />
  </div>
</template>
