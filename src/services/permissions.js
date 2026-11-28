import { AdminApiError } from './adminAuth.js'
import { authorizedAdminRequest } from './adminSession.js'
import { validAdminId } from '../utils/admins.js'
import { isPermission } from '../utils/permissions.js'
import { normalizePermissionQuery } from '../utils/permissionDirectory.js'

export const directoryPermissions = Object.freeze({
  list: 'GET /api/admin/permissions', stats: 'GET /api/admin/permissions/stats',
  update: 'PATCH /api/admin/permissions/{permission}/description',
})
export const permissionDirectoryMeta = {
  title: 'دسترسی‌ها', subtitle: 'فهرست مجوزهای پنل و مدیریت توضیحات آن‌ها',
  requiredPermission: directoryPermissions.list, loadingLayout: 'permissions',
}
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
function invalid() { throw new AdminApiError('پاسخ اطلاعات دسترسی‌ها کامل نیست. دوباره تلاش کنید.', { code: 'invalid_response' }) }

export async function listPermissions(filters, { signal } = {}) {
  const { page, per_page, q } = normalizePermissionQuery(filters)
  const query = new URLSearchParams({ page, per_page })
  if (q) query.set('q', q)
  const result = await authorizedAdminRequest(`permissions?${query}`, { signal })
  const meta = result.meta
  if (!Array.isArray(result.data) || !result.data.every(isPermission)
    || new Set(result.data.map(row => String(row.id))).size !== result.data.length || !record(meta)
    || !['current_page', 'last_page', 'per_page'].every(key => Number.isSafeInteger(meta[key]) && meta[key] >= 1)
    || meta.per_page !== per_page || meta.current_page !== page || !Number.isSafeInteger(meta.total) || meta.total < 0
    || !['from', 'to'].every(key => meta[key] === null || (Number.isSafeInteger(meta[key]) && meta[key] >= 1))
    || result.data.length > meta.per_page
    || (result.data.length ? meta.from !== (meta.current_page - 1) * meta.per_page + 1
      || meta.to !== meta.from + result.data.length - 1 || meta.to > meta.total : meta.from !== null || meta.to !== null)) invalid()
  return result
}

export async function readPermissionStats({ signal } = {}) {
  const result = await authorizedAdminRequest('permissions/stats', { signal })
  if (!record(result.data) || !['total_records', 'current_month_records', 'previous_month_records']
    .every(key => Number.isSafeInteger(result.data[key]) && result.data[key] >= 0)
    || typeof result.data.current_month_growth_percent !== 'number' || !Number.isFinite(result.data.current_month_growth_percent)) invalid()
  return result
}

export async function updatePermissionDescription(id, body, { signal } = {}) {
  if (!validAdminId(id)) throw new Error('شناسه دسترسی معتبر نیست.')
  const result = await authorizedAdminRequest(`permissions/${id}/description`, { method: 'PATCH', body, signal })
  if (!isPermission(result.data) || String(result.data.id) !== String(id) || typeof result.message !== 'string') invalid()
  return result
}
