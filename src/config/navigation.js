import { settingsRouteMeta } from './settings.js'
import { adminManagementPermissions } from '../services/admins.js'

export const navigationSections = [
  { key: 'main', items: [{ path: '/', label: 'پیشخوان', icon: 'category' }] },
  { key: 'management', label: 'مدیریت دسترسی', icon: 'shield-tick', items: [
    { path: '/admins', label: 'مدیریت مدیران', icon: 'user', meta: { requiredPermission: adminManagementPermissions.list } },
  ] },
  { key: 'settings', label: 'سامانه', icon: 'setting-2', items: [
    { path: '/settings', label: 'تنظیمات سامانه', icon: 'setting-2', meta: settingsRouteMeta },
  ] },
]
