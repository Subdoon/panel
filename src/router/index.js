import { subtitleActivityMeta } from '../services/subtitleActivity.js'
import { keysMeta, syncMeta } from '../config/subSource.js'
import { permissionDirectoryMeta } from '../services/permissions.js'
import { settingsRouteMeta } from '../config/settings.js'
import { createRouter, createWebHistory } from 'vue-router'
import { brandedDescription, brandedTitle } from '../config/branding.js'
import { hasAdminSession } from '../services/adminSession.js'
import { adminManagementPermissions, roleRouteMeta } from '../services/admins.js'
import { imageLibraryMeta } from '../services/images.js'
import { catalogImagesMeta } from '../services/catalogImages.js'
import { catalogRoutes } from '../config/catalog.js'
import { contactRouteMeta } from '../services/contactMessages.js'
import { blogRoutes } from './blog.js'
import { pageFooterRoutes } from '../config/pageFooters.js'
import { installPageLoading } from '../services/pageLoading.js'

const routes = [
  { path: '/subtitle-activity', name: 'subtitle-activity', component: () => import('../pages/SubtitleActivityPage.vue'), meta: subtitleActivityMeta },
  ...blogRoutes,
  ...catalogRoutes,
  ...pageFooterRoutes,
  { path: '/comments', name: 'comments', component: () => import('../pages/CommentsPage.vue'), meta: { title: 'دیدگاه‌های پست‌ها', subtitle: 'بررسی و پاسخ به دیدگاه‌های فیلم‌ها و سریال‌ها', requiredPermission: 'GET /api/admin/comments', loadingLayout: 'comments' } },
  { path: '/comments/create', name: 'comment-create', component: () => import('../pages/CommentEditorPage.vue'), meta: { title: 'ثبت دیدگاه مدیر', subtitle: 'نوشتن دیدگاه برای فیلم یا سریال', requiredPermission: 'POST /api/admin/comments', loadingLayout: 'comment-editor' } },
  { path: '/comments/:commentId/edit', name: 'comment-edit', component: () => import('../pages/CommentEditorPage.vue'), meta: { title: 'جزئیات دیدگاه', subtitle: 'بررسی متن، امتیاز و وضعیت انتشار دیدگاه', requiredPermission: 'GET /api/admin/comments/{comment}', loadingLayout: 'comment-editor' } },
  { path: '/subsource/keys', name: 'subsource-keys', component: () => import('../pages/SubSourceKeysPage.vue'), meta: keysMeta },
  { path: '/subsource/sync', name: 'subsource-sync', component: () => import('../pages/SubSourceSyncPage.vue'), meta: syncMeta },
  { path: '/contact-messages', name: 'contact-messages', component: () => import('../pages/ContactMessagesPage.vue'), meta: contactRouteMeta },
  { path: '/posts', name: 'posts', component: () => import('../pages/PostsPage.vue'), meta: { title: 'پست‌ها', subtitle: 'مدیریت آرشیو فیلم‌ها و سریال‌های ساب‌دون', requiredPermission: 'GET /api/admin/posts', loadingLayout: 'list' } },
  { path: '/posts/create', name: 'post-create', component: () => import('../pages/PostEditorPage.vue'), meta: { title: 'پست جدید', subtitle: 'افزودن فیلم یا سریال به آرشیو', requiredPermission: 'POST /api/admin/posts', loadingLayout: 'post-editor' } },
  { path: '/posts/:postId/edit', name: 'post-edit', component: () => import('../pages/PostEditorPage.vue'), meta: { title: 'مدیریت پست', subtitle: 'مشخصات، عوامل و وضعیت انتشار', requiredPermission: 'GET /api/admin/posts/{post}', loadingLayout: 'post-editor' } },
  { path: '/catalog-images', name: 'catalog-images', component: () => import('../pages/CatalogImagesPage.vue'), meta: catalogImagesMeta },
  { path: '/images', name: 'images', component: () => import('../pages/ImagesPage.vue'), meta: imageLibraryMeta },
  { path: '/admin/login', name: 'admin-login', component: () => import('../pages/AdminLoginPage.vue'), meta: { layout: 'auth', title: 'ورود مدیران', subtitle: 'ورود به پنل مدیریت ساب‌دون' } },
  { path: '/', name: 'dashboard', component: () => import('../pages/DashboardPage.vue'), meta: { title: 'پیشخوان', subtitle: 'پنل مدیریت ساب‌دون' } },
  { path: '/settings', name: 'settings', component: () => import('../pages/SettingsPage.vue'), meta: settingsRouteMeta },
  { path: '/permissions', name: 'permissions', component: () => import('../pages/PermissionsPage.vue'), meta: permissionDirectoryMeta },
  { path: '/roles', name: 'roles', component: () => import('../pages/RolesPage.vue'), meta: roleRouteMeta },
  { path: '/admins', name: 'admins', component: () => import('../pages/AdminsPage.vue'), meta: { title: 'مدیریت مدیران', subtitle: 'اعضای تیم، نقش‌ها و دسترسی‌ها', requiredPermission: adminManagementPermissions.list, loadingLayout: 'admins' } },
  { path: '/admin/admins', redirect: { name: 'admins' } },
  { path: '/admin/profile', name: 'admin-profile', component: () => import('../pages/AdminProfilePage.vue'), meta: { title: 'پروفایل مدیر', subtitle: 'اطلاعات حساب و دسترسی‌های مدیریتی', loadingLayout: 'details' } },
  { path: '/access-denied', name: 'access-denied', component: () => import('../pages/AccessDeniedPage.vue'), meta: { title: 'دسترسی محدود', subtitle: 'بررسی مجوز حساب مدیریتی' } },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../pages/NotFoundPage.vue'), meta: { title: 'صفحه پیدا نشد', subtitle: 'نشانی صفحه را بررسی کنید' } },
]

const router = createRouter({ history: createWebHistory(), routes })
installPageLoading(router)
router.beforeEach(to => {
  if (to.meta.layout === 'auth') return true
  if (!hasAdminSession()) return { name: 'admin-login', query: { redirect: to.fullPath } }
  return true
})
router.afterEach(to => {
  document.title = brandedTitle(to.meta.title)
  document.querySelector('meta[name="description"]')?.setAttribute('content', brandedDescription(to.meta.subtitle))
})

export default router
