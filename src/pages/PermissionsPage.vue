<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseSortHeader from '../components/base/BaseSortHeader.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import PermissionsStats from '../components/permissions/PermissionsStats.vue'
import PermissionsListSkeleton from '../components/permissions/PermissionsListSkeleton.vue'
import PermissionMethodBadge from '../components/permissions/PermissionMethodBadge.vue'
import PermissionEditorDialog from '../components/permissions/PermissionEditorDialog.vue'
import { usePermissions } from '../composables/usePermissions.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { paginationItems } from '../utils/pagination.js'
import { permissionMethods, permissionSortFields } from '../utils/permissionDirectory.js'
import { adminManagementPermissions } from '../services/admins.js'
import { adminPermissions } from '../services/adminSession.js'
import { canAccess } from '../utils/permissions.js'
import '../styles/posts.css'
import '../styles/management.css'
import '../styles/permissions.css'

const { list, stats, filters, queryError, method, sort, visible, can, load, loadStats, refresh, setFilter, reset, changePage, sortBy } = usePermissions(useRoute(), useRouter())
usePageLoading(() => list.loading || stats.loading)
const canManageAdmins = computed(() => canAccess(adminPermissions.value, adminManagementPermissions.list))
const editing = ref(null)
const number = value => new Intl.NumberFormat('fa-IR').format(value)
const pages = computed(() => paginationItems(list.meta?.current_page || 1, list.meta?.last_page || 1))
const directionOptions = [{ value: 'asc', label: 'صعودی' }, { value: 'desc', label: 'نزولی' }]
const sizes = computed(() => [...new Set([10, 15, 25, 50, 100, filters.value.per_page])].sort((a, b) => a - b).map(value => ({ value, label: number(value) })))
function edit(permission) { if (can('update')) editing.value = permission }
function resetLocal() { method.value = ''; sort.sort_by = 'name'; sort.sort_direction = 'asc' }
</script>

<template>
  <div class="permissions-page">
    <PermissionsStats
      v-if="can('stats')"
      :data="stats.data"
      :loading="stats.loading"
      :error="stats.error"
      :status="stats.status"
      @retry="loadStats"
    />
    <BaseCard class="posts-library permission-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="shield-tick" /></span><div><h2>فهرست دسترسی‌ها</h2><p>نام، مسیر و توضیح مجوزهای مدیریتی</p></div>
        </div>
        <BaseRefreshButton
          :loading="list.loading || stats.loading"
          label="به‌روزرسانی دسترسی‌ها"
          @click="refresh"
        />
      </header>
      <div class="permission-intro">
        <BaseIcon name="info-circle" /><p>توضیح هر مجوز در فهرست دسترسی‌های مدیران هم نمایش داده می‌شود.</p>
        <RouterLink
          v-if="canManageAdmins"
          to="/admins"
        >مدیریت مدیران</RouterLink>
      </div>
      <div class="permission-toolbar">
        <BaseListingSearch
          :model-value="filters.q"
          label="جست‌وجو در همه دسترسی‌ها"
          :maxlength="255"
          @search="setFilter('q', $event)"
        />
        <div class="permission-select-field permission-page-size">
          <label for="permission-page-size">تعداد در صفحه</label><BaseSelect
            id="permission-page-size"
            :model-value="filters.per_page"
            :options="sizes"
            @update:model-value="setFilter('per_page', $event)"
          />
        </div>
      </div>
      <div class="permission-local-controls">
        <div class="permission-local-caption">
          <strong><BaseIcon name="setting-2" />نمای همین صفحه</strong><small>فیلتر متد و ترتیب نمایش فقط روی ردیف‌های این صفحه اعمال می‌شوند.</small>
        </div>
        <div class="permission-select-field">
          <label for="permission-method">متد درخواست</label><BaseSelect
            id="permission-method"
            v-model="method"
            :options="permissionMethods"
          />
        </div>
        <div class="permission-select-field">
          <label for="permission-sort">مرتب‌سازی بر اساس</label><BaseSelect
            id="permission-sort"
            v-model="sort.sort_by"
            :options="permissionSortFields"
          />
        </div>
        <div class="permission-select-field">
          <label for="permission-direction">ترتیب نمایش</label><BaseSelect
            id="permission-direction"
            v-model="sort.sort_direction"
            :options="directionOptions"
          />
        </div>
        <button
          v-if="method || sort.sort_by !== 'name' || sort.sort_direction !== 'asc'"
          class="permission-reset"
          type="button"
          @click="resetLocal"
        >
          بازنشانی نما
        </button>
      </div>
      <div
        v-if="filters.q && !queryError"
        class="posts-active-filters"
      >
        <button
          type="button"
          aria-label="حذف جست‌وجوی دسترسی‌ها"
          @click="setFilter('q', '')"
        >
          <bdi>جست‌وجو: {{ filters.q }}</bdi><BaseIcon name="close-circle" />
        </button>
      </div>
      <div class="posts-results-bar">
        <p aria-live="polite">
          <template v-if="list.loading">
            در حال دریافت دسترسی‌ها…
          </template><template v-else-if="list.meta && !list.error && !queryError">
            <strong>{{ number(visible.length) }}</strong> از {{ number(list.data.length) }} ردیف این صفحه<template v-if="filters.q">
              ، مطابق جست‌وجو
            </template>
          </template><template v-else>
            دسترسی‌های پنل
          </template>
        </p>
        <span class="posts-order"><BaseIcon name="shield-tick" />{{ can('update') ? 'امکان ویرایش توضیح' : 'مشاهده دسترسی‌ها' }}</span>
      </div>
      <template v-if="queryError">
        <BaseErrorState :message="queryError" /><div class="posts-error-actions">
          <BaseButton
            variant="secondary"
            @click="reset"
          >
            بازنشانی جست‌وجو و صفحه‌بندی
          </BaseButton>
        </div>
      </template>
      <PermissionsListSkeleton v-else-if="list.loading" />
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
          :filtered="Boolean(filters.q || method || filters.page > 1)"
          :title="method && list.data.length ? 'در این صفحه متدی مطابق فیلتر نیست' : filters.q ? 'دسترسی مطابق جست‌وجو پیدا نشد' : filters.page > 1 ? 'این صفحه ردیفی ندارد' : 'هنوز دسترسی‌ای ثبت نشده است'"
          :description="method && list.data.length ? 'فیلتر متد را تغییر دهید یا صفحه دیگری را ببینید.' : filters.q ? 'نام، متد، مسیر یا توضیح دیگری را جست‌وجو کنید.' : filters.page > 1 ? 'برای مشاهده دسترسی‌ها به صفحه اول برگردید.' : 'دسترسی‌های ثبت‌شده در سامانه در این بخش نمایش داده می‌شوند.'"
        >
          <BaseButton
            v-if="method"
            variant="secondary"
            @click="method = ''"
          >
            نمایش همه متدها در این صفحه
          </BaseButton>
          <BaseButton
            v-else-if="filters.q || filters.page > 1"
            variant="secondary"
            @click="reset"
          >
            بازگشت به فهرست دسترسی‌ها
          </BaseButton>
        </BaseEmptyState>
        <template v-else>
          <div
            class="table-scroll permission-table-scroll"
            role="region"
            tabindex="0"
            aria-label="جدول دسترسی‌های پنل"
          >
            <table class="posts-table permission-table">
              <caption class="sr-only">
                فهرست دسترسی‌ها؛ مرتب‌سازی ستون‌ها روی همین صفحه انجام می‌شود.
              </caption>
              <thead>
                <tr>
                  <BaseSortHeader
                    field="method"
                    label="متد"
                    :sort="sort"
                    @sort="sortBy"
                  /><BaseSortHeader
                    field="name"
                    label="نام دسترسی"
                    :sort="sort"
                    @sort="sortBy"
                  /><BaseSortHeader
                    field="endpoint"
                    label="مسیر"
                    :sort="sort"
                    @sort="sortBy"
                  /><th scope="col">
                    توضیح دسترسی
                  </th><th scope="col">
                    <span class="sr-only">عملیات</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="permission in visible"
                  :key="permission.id"
                >
                  <td>
                    <PermissionMethodBadge
                      :method="permission.method"
                      :wildcard="permission.name === '*'"
                    />
                  </td>
                  <th scope="row">
                    <div class="permission-identity">
                      <strong v-if="permission.name === '*'">دسترسی کامل</strong><bdi
                        dir="ltr"
                        class="permission-code"
                      >{{ permission.name }}</bdi><small>شناسه <bdi dir="ltr">#{{ permission.id }}</bdi></small>
                    </div>
                  </th>
                  <td>
                    <bdi
                      v-if="permission.endpoint"
                      dir="ltr"
                      class="permission-code"
                    >{{ permission.endpoint }}</bdi><span
                      v-else
                      class="permission-no-description"
                    >{{ permission.name === '*' ? 'تمام مسیرها' : 'تعیین نشده' }}</span>
                  </td>
                  <td>
                    <p
                      v-if="permission.description"
                      class="permission-description"
                      dir="auto"
                    >
                      {{ permission.description }}
                    </p><span
                      v-else
                      class="permission-no-description"
                    >بدون توضیح</span>
                  </td>
                  <td>
                    <div class="management-actions">
                      <button
                        v-if="can('update')"
                        type="button"
                        class="management-icon-button"
                        :aria-label="`ویرایش توضیح ${permission.name}`"
                        title="ویرایش توضیح"
                        @click="edit(permission)"
                      >
                        <BaseIcon name="edit" />
                      </button><BaseCopyButton
                        :value="permission.name"
                        label="نام دسترسی"
                      />
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="permission-cards">
            <article
              v-for="permission in visible"
              :key="permission.id"
              class="permission-card"
            >
              <header>
                <PermissionMethodBadge
                  :method="permission.method"
                  :wildcard="permission.name === '*'"
                /><bdi dir="ltr">#{{ permission.id }}</bdi>
              </header>
              <div class="permission-identity">
                <strong v-if="permission.name === '*'">دسترسی کامل</strong><bdi
                  dir="ltr"
                  class="permission-code"
                >{{ permission.name }}</bdi>
              </div>
              <bdi
                dir="ltr"
                class="permission-card-path"
              >{{ permission.endpoint || (permission.name === '*' ? 'تمام مسیرها' : 'مسیر تعیین نشده') }}</bdi>
              <p
                v-if="permission.description"
                class="permission-description"
                dir="auto"
              >
                {{ permission.description }}
              </p><span
                v-else
                class="permission-no-description"
              >بدون توضیح</span>
              <footer>
                <div class="management-actions">
                  <button
                    v-if="can('update')"
                    type="button"
                    class="management-icon-button"
                    :aria-label="`ویرایش توضیح ${permission.name}`"
                    @click="edit(permission)"
                  >
                    <BaseIcon name="edit" />
                  </button><BaseCopyButton
                    :value="permission.name"
                    label="نام دسترسی"
                  />
                </div>
              </footer>
            </article>
          </div>
        </template>
        <footer
          v-if="list.meta && list.meta.total > 0"
          class="posts-pagination permission-pagination"
        >
          <div><span>ردیف {{ number(list.meta.from || 0) }} تا {{ number(list.meta.to || 0) }} از {{ number(list.meta.total) }} دسترسی{{ filters.q ? ' مطابق جست‌وجو' : '' }}</span><small v-if="method">پس از فیلتر متد: {{ number(visible.length) }} ردیف در این صفحه</small></div>
          <nav aria-label="صفحه‌بندی دسترسی‌ها">
            <button
              type="button"
              aria-label="صفحه قبل دسترسی‌ها"
              :disabled="list.meta.current_page <= 1"
              @click="changePage(list.meta.current_page - 1)"
            >
              <BaseIcon name="arrow-right-01" />
            </button>
            <template
              v-for="item in pages"
              :key="item"
            >
              <button
                v-if="typeof item === 'number'"
                type="button"
                :aria-label="`صفحه ${number(item)}`"
                :aria-current="item === list.meta.current_page ? 'page' : undefined"
                @click="changePage(item)"
              >
                {{ number(item) }}
              </button><span
                v-else
                aria-hidden="true"
              >…</span>
            </template>
            <button
              type="button"
              aria-label="صفحه بعد دسترسی‌ها"
              :disabled="list.meta.current_page >= list.meta.last_page"
              @click="changePage(list.meta.current_page + 1)"
            >
              <BaseIcon name="arrow-left-01" />
            </button>
          </nav>
        </footer>
      </template>
    </BaseCard>
    <PermissionEditorDialog
      :open="Boolean(editing)"
      :permission="editing"
      @close="editing = null"
      @saved="load()"
    />
  </div>
</template>
