<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseKebabMenu from '../components/base/BaseKebabMenu.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import AdminPagination from '../components/admins/AdminPagination.vue'
import AdminsLoading from '../components/admins/AdminsLoading.vue'
import RoleDialog from '../components/roles/RoleDialog.vue'
import { canManageRole, useRoles } from '../composables/useRoles.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { toPersianDigits } from '../utils/digits.js'
import '../styles/posts.css'
import '../styles/management.css'
import '../styles/admins.css'

const { list, rows, search, load, page, perPage, changePage, removing, pending, remove, afterMutation } = useRoles(useRoute(), useRouter())
usePageLoading(() => list.loading)
const target = ref(null)
const mode = ref('')
const sizes = [15, 30, 50, 100].map(value => ({ value: String(value), label: toPersianDigits(value) }))
function actions(role) {
  return [
    { id: 'view', label: 'مشاهده مجوزها', icon: 'eye' },
    canManageRole('update', role) && { id: 'edit', label: 'ویرایش نقش', icon: 'edit' },
    canManageRole('delete', role) && { id: 'delete', label: 'حذف نقش', icon: 'trash', tone: 'danger' },
  ].filter(Boolean)
}
function open(action, role = null) {
  if (action === 'delete') removing.value = role
  else {
    target.value = role
    mode.value = action
  }
}
function openMenuAction(action, role) {
  // The teleported menu item disappears when selected. Restore to its row trigger.
  document.getElementById(`role-actions-${role.id}`)?.querySelector('[aria-haspopup="menu"]')?.focus({ preventScroll: true })
  open(action, role)
}
</script>

<template>
  <div class="admins-page">
    <BaseCard class="posts-library admins-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="profile-2user-bulk" /></span>
          <div><h2>نقش‌های مدیریتی</h2><p>مجوزهای هر نقش به مدیران دارای آن نقش داده می‌شود.</p></div>
        </div>
        <BaseRefreshButton
          label="به‌روزرسانی نقش‌ها"
          :loading="list.loading"
          @click="load"
        />
      </header>
      <div class="posts-toolbar">
        <BaseListingSearch
          :model-value="search"
          label="جست‌وجوی نام یا شناسه در این صفحه"
          @search="search = $event"
        />
        <div class="posts-status-select">
          <label for="roles-size">تعداد در صفحه</label>
          <BaseSelect
            id="roles-size"
            :model-value="String(perPage)"
            :options="sizes"
            @update:model-value="changePage(1, $event)"
          />
        </div>
      </div>
      <AdminsLoading
        v-if="list.loading"
        aria-label="دریافت فهرست نقش‌ها"
      />
      <BaseErrorState
        v-else-if="list.error"
        :message="list.error"
        :retryable="list.status !== 403"
        @retry="load"
      />
      <BaseEmptyState
        v-else-if="!rows.length"
        icon="profile-2user-bulk"
        :filtered="Boolean(search)"
        :title="search ? 'نقشی با این مشخصات پیدا نشد' : 'هنوز نقشی ثبت نشده است'"
        :description="search ? 'نام یا شناسه دیگری را در این صفحه جست‌وجو کنید.' : 'نقش‌های تعریف‌شده برای مدیران اینجا نمایش داده می‌شوند.'"
      >
        <BaseButton
          v-if="search"
          variant="secondary"
          @click="search = ''"
        >
          پاک کردن جست‌وجو
        </BaseButton>
      </BaseEmptyState>
      <div
        v-else
        class="table-scroll"
        role="region"
        tabindex="0"
        aria-label="جدول نقش‌ها"
      >
        <table class="posts-table roles-table">
          <thead>
            <tr>
              <th scope="col">
                نام نقش
              </th><th scope="col">
                مجوزها
              </th><th scope="col">
                عملیات
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="role in rows"
              :key="role.id"
            >
              <th scope="row">
                <div class="admin-identity admin-identity--compact">
                  <span class="admin-avatar"><BaseIcon name="shield-tick" /></span>
                  <div><strong dir="auto">{{ role.name }}</strong><span>شناسه <bdi dir="ltr">{{ toPersianDigits(role.id) }}</bdi></span></div>
                </div>
              </th>
              <td>
                <button
                  type="button"
                  class="admins-permission-link"
                  :aria-label="`مجوزهای ${role.name}`"
                  @click="open('view', role)"
                >
                  {{ toPersianDigits(role.permissions.length) }} مجوز
                </button>
              </td>
              <td :id="`role-actions-${role.id}`">
                <BaseKebabMenu
                  :label="`عملیات ${role.name}`"
                  :items="actions(role)"
                  @select="openMenuAction($event, role)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AdminPagination
        v-if="list.meta"
        :meta="list.meta"
        :disabled="pending"
        :label="`صفحه‌بندی نقش‌ها، صفحه ${toPersianDigits(page)}`"
        @page="changePage"
      />
    </BaseCard>
    <BaseCreateFab
      v-if="canManageRole('create')"
      label="افزودن نقش"
      @click="open('create')"
    />
    <RoleDialog
      :open="Boolean(mode)"
      :mode="mode"
      :role="target"
      @close="mode = ''"
      @saved="afterMutation"
    />
    <BaseConfirmDialog
      :open="Boolean(removing)"
      :pending="pending"
      danger
      title="حذف نقش"
      confirm-label="حذف نقش"
      :description="`با حذف نقش «${removing?.name ?? ''}»، همهٔ مدیران دارای این نقش مجوزهایی را که فقط از آن گرفته‌اند از دست می‌دهند.`"
      @confirm="remove"
      @cancel="removing = null"
    />
  </div>
</template>

<style scoped>
.roles-table { min-width: 305px; }
.roles-table th:first-child { width: 56%; }
.roles-table .admin-avatar svg { width: 21px; height: 21px; }
.roles-table .admins-permission-link { white-space: nowrap; }
@media (max-width: 640px) {
  .roles-table .admin-avatar { display: none; }
  .roles-table :is(th, td) { padding-inline: 10px; }
}
</style>
