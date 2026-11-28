import { adminManagementPermissions } from '../services/admins.js'

export const navigationSections = [
  { key: 'main', items: [{ path: '/', label: 'پیشخوان', icon: 'category' }] },
  { key: 'management', label: 'مدیریت دسترسی', icon: 'shield-tick', items: [
    { path: '/admins', label: 'مدیریت مدیران', icon: 'user', meta: { requiredPermission: adminManagementPermissions.list } },
  ] },
]
