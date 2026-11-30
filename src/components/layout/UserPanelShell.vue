<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { toast } from '../../services/toast.js'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import UserSidebar from './UserSidebar.vue'
import BlogPageSkeleton from '../blog/BlogPageSkeleton.vue'
import CommentsSkeleton from '../comments/CommentsSkeleton.vue'
import PageFootersSkeleton from '../page-footers/PageFootersSkeleton.vue'
import PageFooterEditorSkeleton from '../page-footers/PageFooterEditorSkeleton.vue'
import PostEditorSkeleton from '../posts/PostEditorSkeleton.vue'
import SettingsSkeleton from '../settings/SettingsSkeleton.vue'
import InboxSkeleton from '../contact/InboxSkeleton.vue'
import CatalogRouteSkeleton from '../catalog/CatalogRouteSkeleton.vue'
import PermissionsPageSkeleton from '../permissions/PermissionsPageSkeleton.vue'
import { canAccess } from '../../utils/permissions.js'
import { directoryPermissions } from '../../services/permissions.js'
import AdminsPageSkeleton from '../admins/AdminsPageSkeleton.vue'
import AdminProfileSkeleton from './AdminProfileSkeleton.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import ImagesLoading from '../images/ImagesLoading.vue'
import { canManageAdmin } from '../../composables/useAdmins.js'
import BasePageSkeleton from '../base/BasePageSkeleton.vue'
import DashboardSkeleton from '../dashboard/DashboardSkeleton.vue'
import { useAdminPageAccess } from '../../composables/useAdminPageAccess.js'
import { usePageLoading } from '../../composables/usePageLoading.js'
import { adminPermissions, logoutAdmin } from '../../services/adminSession.js'
import { closeAnimatedDialog, showAnimatedDialog } from '../../services/dialogMotion.js'

const route = useRoute()
const router = useRouter()
const { ready: pageReady, profileError, retry } = useAdminPageAccess(route, router)
usePageLoading(() => !pageReady.value && !profileError.value)
const logoutPending = ref(false)
const mobileMenu = ref(null)
const menuTrigger = ref(null)
const pageHeading = ref(null)
const workspaceScroll = ref(null)
let storedTheme
try { storedTheme = localStorage.getItem('subdoon-theme') } catch { /* Storage may be blocked. */ }
const theme = ref(storedTheme === 'dark' ? 'dark' : 'light')
let restoreMenuFocus = true

function applyTheme() {
  document.documentElement.dataset.theme = theme.value
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.value === 'dark' ? '#1f1f1f' : '#ffffff')
}

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
  try { localStorage.setItem('subdoon-theme', theme.value) } catch { /* Theme still works in memory. */ }
  applyTheme()
}

async function handleLogout() {
  if (logoutPending.value) return
  logoutPending.value = true
  try {
    await logoutAdmin()
    toast.success('با موفقیت خارج شدید.')
    await router.replace({ name: 'admin-login' })
  } catch (error) {
    toast.apiError(error, 'خروج انجام نشد. دوباره تلاش کنید.')
  } finally {
    logoutPending.value = false
  }
}

applyTheme()

function openMenu() {
  if (mobileMenu.value?.open) return
  restoreMenuFocus = true
  showAnimatedDialog(mobileMenu.value)
}

function closeMenu({ restoreFocus = true } = {}) {
  restoreMenuFocus = restoreFocus
  return closeAnimatedDialog(mobileMenu.value)
}

function handleMenuClosed() {
  if (restoreMenuFocus) menuTrigger.value?.$el?.focus()
}

watch(() => route.path, async () => {
  await closeMenu({ restoreFocus: false })
  await nextTick()
  workspaceScroll.value?.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  pageHeading.value?.focus({ preventScroll: true })
})

onBeforeUnmount(() => mobileMenu.value?.close())
</script>

<template>
  <a
    class="skip-link"
    href="#main-content"
  >رفتن به محتوای اصلی</a>
  <div class="app-shell">
    <aside class="desktop-sidebar">
      <UserSidebar />
    </aside>
    <div class="workspace">
      <header class="topbar">
        <div class="flex items-center gap-4">
          <BaseButton
            ref="menuTrigger"
            class="mobile-menu-trigger"
            variant="secondary"
            aria-haspopup="dialog"
            aria-controls="mobile-navigation"
            aria-label="باز کردن فهرست"
            @click="openMenu"
          >
            <BaseIcon name="menu" />
          </BaseButton>
          <div>
            <h1
              ref="pageHeading"
              tabindex="-1"
            >
              {{ route.meta.title }}
            </h1>
            <p>{{ route.meta.subtitle }}</p>
          </div>
        </div>
        <div class="topbar-actions">
          <button
            v-tooltip="{ text: theme === 'light' ? 'فعال‌کردن حالت تیره' : 'فعال‌کردن حالت روشن', placement: 'bottom' }"
            type="button"
            class="theme-switch"
            :aria-label="theme === 'light' ? 'فعال‌کردن حالت تیره' : 'فعال‌کردن حالت روشن'"
            :aria-checked="theme === 'dark'"
            role="switch"
            @click="toggleTheme"
          >
            <span class="theme-switch-thumb"><BaseIcon :name="theme === 'light' ? 'moon' : 'sun'" /></span>
          </button>
          <button
            v-tooltip="{ text: 'خروج از حساب مدیر', placement: 'bottom' }"
            class="logout-button"
            type="button"
            :disabled="logoutPending"
            aria-label="خروج از حساب مدیر"
            @click="handleLogout"
          >
            <span
              v-if="logoutPending"
              class="logout-spinner"
              aria-hidden="true"
            />
            <BaseIcon
              v-else
              name="logout-01"
            />
            <span class="logout-label">{{ logoutPending ? 'در حال خروج…' : 'خروج' }}</span>
          </button>
        </div>
      </header>

      <div
        ref="workspaceScroll"
        class="workspace-scroll"
      >
        <main
          id="main-content"
          class="page-content"
          tabindex="-1"
        >
          <RouterView v-if="pageReady" />
          <BaseErrorState
            v-else-if="profileError"
            :message="profileError.message"
            :retryable="profileError.status !== 403"
            @retry="retry"
          />
          <AdminProfileSkeleton v-else-if="route.name === 'admin-profile'" />
          <DashboardSkeleton v-else-if="route.name === 'dashboard'" />
          <PostEditorSkeleton v-else-if="route.meta.loadingLayout === 'post-editor'" />
          <CommentsSkeleton
            v-else-if="['comments', 'comment-editor'].includes(route.meta.loadingLayout)"
            :editor="route.meta.loadingLayout === 'comment-editor'"
          />
          <BasePageSkeleton
            v-else-if="route.name === 'posts' || route.name === 'roles'"
            layout="list"
          />
          <BlogPageSkeleton
            v-else-if="route.meta.loadingLayout?.startsWith('blog-')"
            :layout="route.meta.loadingLayout"
          />
          <CatalogRouteSkeleton
            v-else-if="route.meta.catalog"
            :layout="route.meta.loadingLayout"
          />
          <SettingsSkeleton v-else-if="route.meta.loadingLayout === 'settings'" />
          <PageFootersSkeleton v-else-if="route.meta.loadingLayout === 'page-footers'" />
          <PageFooterEditorSkeleton v-else-if="route.meta.loadingLayout === 'page-footer-editor'" />
          <InboxSkeleton v-else-if="route.meta.loadingLayout === 'inbox'" />
          <PermissionsPageSkeleton
            v-else-if="route.meta.loadingLayout === 'permissions'"
            :stats="canAccess(adminPermissions, directoryPermissions.stats)"
          />
          <AdminsPageSkeleton
            v-else-if="route.meta.loadingLayout === 'admins'"
            :stats="canManageAdmin('stats')"
          />
          <ImagesLoading v-else-if="route.meta.loadingLayout === 'images'" />
          <BasePageSkeleton
            v-else
            layout="details"
          />
        </main>
      </div>
    </div>
  </div>
  <dialog
    id="mobile-navigation"
    ref="mobileMenu"
    class="mobile-drawer dialog-frame"
    aria-labelledby="mobile-navigation-title"
    @click="($event.target === mobileMenu) && closeMenu()"
    @cancel.prevent="closeMenu()"
    @close="handleMenuClosed"
  >
    <header class="dialog-frame-header">
      <h2 id="mobile-navigation-title">
        منوی مدیریت
      </h2>
      <button
        type="button"
        class="dialog-frame-close"
        aria-label="بستن منو"
        @click="closeMenu()"
      >
        <BaseIcon name="close-circle" />
      </button>
    </header>
    <div class="mobile-drawer-content dialog-frame-body">
      <UserSidebar @navigate="closeMenu({ restoreFocus: false })" />
    </div>
  </dialog>
</template>

<style scoped>
.mobile-drawer.dialog-frame[open] { max-height: 100dvh; }
.mobile-drawer.dialog-frame[open] .mobile-drawer-content { overflow: hidden; padding: 0 12px max(14px, env(safe-area-inset-bottom)); scrollbar-gutter: auto; }
.mobile-drawer.dialog-frame[open] .dialog-frame-header { padding: 10px 16px; cursor: default; touch-action: auto; }
.mobile-drawer.dialog-frame[open] .dialog-frame-header::before { display: none; }
.shell-auth-error { margin: 0 24px; padding: 8px 12px; border-radius: 10px; background: var(--danger-bg); color: var(--danger); font-size: 11px; }
</style>
