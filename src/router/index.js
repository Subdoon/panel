import { createRouter, createWebHistory } from 'vue-router'
import { brandedDescription, brandedTitle } from '../config/branding.js'
import { adminPermissions, ensureAdminProfile, hasAdminSession } from '../services/adminSession.js'
import { adminLoginLocation, hasRouteAccess, safeAdminRedirect } from '../utils/adminRouteAccess.js'

const routes = [
  { path: '/admin/login', name: 'admin-login', component: () => import('../pages/AdminLoginPage.vue'), meta: { layout: 'auth', title: 'ورود مدیران', subtitle: 'ورود به پنل مدیریت ساب‌دون' } },
  { path: '/', redirect: { name: 'admin-profile' } },
  { path: '/admin/profile', name: 'admin-profile', component: () => import('../pages/AdminProfilePage.vue'), meta: { title: 'پروفایل مدیر', subtitle: 'اطلاعات حساب و دسترسی‌های مدیریتی', loadingLayout: 'details' } },
  { path: '/access-denied', name: 'access-denied', component: () => import('../pages/AccessDeniedPage.vue'), meta: { title: 'دسترسی محدود', subtitle: 'بررسی مجوز حساب مدیریتی' } },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../pages/NotFoundPage.vue'), meta: { title: 'صفحه پیدا نشد', subtitle: 'نشانی صفحه را بررسی کنید' } },
]

export const navigationSections = [{ key: 'main', items: [
  { path: '/admin/profile', label: 'پروفایل من', icon: 'user' },
] }]

const router = createRouter({ history: createWebHistory(), routes })
router.beforeEach(async to => {
  if (to.meta.layout === 'auth') return true
  if (!hasAdminSession()) return { name: 'admin-login', query: { redirect: to.fullPath } }
  try { await ensureAdminProfile() } catch (error) { return adminLoginLocation(to.fullPath, error) }
  if (!hasRouteAccess(to.meta, adminPermissions.value)) return { name: 'access-denied' }
  return true
})
router.afterEach(to => {
  document.title = brandedTitle(to.meta.title)
  document.querySelector('meta[name="description"]')?.setAttribute('content', brandedDescription(to.meta.subtitle))
})

export { safeAdminRedirect }
export default router
