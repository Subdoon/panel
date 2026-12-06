import { subtitleActivityMeta } from '../services/subtitleActivity.js'
import { subSourceNavigation } from './subSource.js'
import { permissionDirectoryMeta } from '../services/permissions.js'
import { settingsRouteMeta } from './settings.js'
import { adminManagementPermissions, roleRouteMeta } from '../services/admins.js'
import { imageLibraryMeta } from '../services/images.js'
import { catalogImagesMeta } from '../services/catalogImages.js'
import { catalogNavigation } from './catalog.js'
import { contactRouteMeta } from '../services/contactMessages.js'
import { blogNavigationItems } from './blogNavigation.js'
import { pageFooterMeta } from './pageFooters.js'

export const navigationSections = [
  { key: 'main', items: [
    { path: '/', label: 'پیشخوان', icon: 'category' },
    { path: '/subtitle-activity', label: subtitleActivityMeta.title, icon: 'chart-2', meta: subtitleActivityMeta },
    { path: '/contact-messages', label: contactRouteMeta.title, icon: 'messages', meta: contactRouteMeta },
    { path: '/content/page-footers', label: pageFooterMeta.title, icon: 'document-text', meta: pageFooterMeta },
  ] },
  { key: 'posts', label: 'مدیریت پست‌ها', icon: 'video-play', items: [
    { path: '/posts', label: 'پست‌ها', icon: 'video-play', meta: { requiredPermission: 'GET /api/admin/posts' } },
    { path: '/comments', label: 'دیدگاه‌های پست‌ها', icon: 'message-text', meta: { requiredPermission: 'GET /api/admin/comments' } },
  ] },
  { key: 'media', label: 'رسانه‌ها', icon: 'gallery', items: [
    { path: '/catalog-images', label: catalogImagesMeta.title, icon: 'gallery', meta: catalogImagesMeta },
    { path: '/images', label: 'کتابخانه تصاویر', icon: 'gallery', meta: imageLibraryMeta },
  ] },
  catalogNavigation,
  { key: 'blog', label: 'بلاگ', icon: 'document-text', items: blogNavigationItems },
  subSourceNavigation,
  { key: 'management', label: 'مدیریت دسترسی', icon: 'shield-tick', items: [
    { path: '/permissions', label: 'دسترسی‌ها', icon: 'shield-tick', meta: permissionDirectoryMeta },
    { path: '/roles', label: roleRouteMeta.title, icon: 'profile-2user-bulk', meta: roleRouteMeta },
    { path: '/admins', label: 'مدیریت مدیران', icon: 'user', meta: { requiredPermission: adminManagementPermissions.list } },
  ] },
  { key: 'settings', label: 'سامانه', icon: 'setting-2', items: [
    { path: '/settings', label: 'تنظیمات سامانه', icon: 'setting-2', meta: settingsRouteMeta },
  ] },
]
