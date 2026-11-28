import { settingsRouteMeta } from '../config/settings.js'
import { createRouter, createWebHistory } from 'vue-router'
import { brandedDescription, brandedTitle } from '../config/branding.js'
import { hasAdminSession } from '../services/adminSession.js'
import { adminManagementPermissions } from '../services/admins.js'
import { imageLibraryMeta } from '../services/images.js'
import { catalogRoutes } from '../config/catalog.js'

const routes = [
  ...catalogRoutes,
  { path: '/images', name: 'images', component: () => import('../pages/ImagesPage.vue'), meta: imageLibraryMeta },
  { path: '/admin/login', name: 'admin-login', component: () => import('../pages/AdminLoginPage.vue'), meta: { layout: 'auth', title: 'ورود مدیران', subtitle: 'ورود به پنل مدیریت ساب‌دون' } },
  { path: '/', name: 'dashboard', component: () => import('../pages/DashboardPage.vue'), meta: { title: 'پیشخوان', subtitle: 'پنل مدیریت ساب‌دون' } },
  { path: '/settings', name: 'settings', component: () => import('../pages/SettingsPage.vue'), meta: settingsRouteMeta },
  { path: '/admins', name: 'admins', component: () => import('../pages/AdminsPage.vue'), meta: { title: 'مدیریت مدیران', subtitle: 'اعضای تیم، نقش‌ها و دسترسی‌ها', requiredPermission: adminManagementPermissions.list, loadingLayout: 'admins' } },
  { path: '/admin/admins', redirect: { name: 'admins' } },
  { path: '/admin/profile', name: 'admin-profile', component: () => import('../pages/AdminProfilePage.vue'), meta: { title: 'پروفایل مدیر', subtitle: 'اطلاعات حساب و دسترسی‌های مدیریتی', loadingLayout: 'details' } },
  { path: '/access-denied', name: 'access-denied', component: () => import('../pages/AccessDeniedPage.vue'), meta: { title: 'دسترسی محدود', subtitle: 'بررسی مجوز حساب مدیریتی' } },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../pages/NotFoundPage.vue'), meta: { title: 'صفحه پیدا نشد', subtitle: 'نشانی صفحه را بررسی کنید' } },
]

const router = createRouter({ history: createWebHistory(), routes })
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
