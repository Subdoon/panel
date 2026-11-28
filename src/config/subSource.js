const keys = '/api/admin/subsource/keys'
export const keyPermissions = {
  list: `GET ${keys}`, create: `POST ${keys}`,
  update: `PATCH ${keys}/{key}`, remove: `DELETE ${keys}/{key}`,
}
export const keysMeta = {
  title: 'کلیدها و سهمیهٔ مصرف', subtitle: 'مدیریت کلیدهای اتصال به ساب‌سورس',
  requiredAnyPermissions: [keyPermissions.list, keyPermissions.create], loadingLayout: 'list',
}
export const syncMeta = {
  title: 'وضعیت همگام‌سازی', subtitle: 'پایش زیرنویس‌های ساب‌سورس و کارهای معوق',
  requiredPermission: 'GET /api/admin/subsource/sync', loadingLayout: 'details',
}
export const subSourceNavigation = {
  key: 'subsource', label: 'ساب‌سورس', icon: 'global', items: [
    { path: '/subsource/keys', label: keysMeta.title, icon: 'lock', meta: keysMeta },
    { path: '/subsource/sync', label: syncMeta.title, icon: 'timer', meta: syncMeta },
  ],
}
