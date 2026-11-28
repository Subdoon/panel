import { AdminApiError } from './adminAuth.js'
import { authorizedAdminRequest } from './adminSession.js'
import { validAdminId } from '../utils/admins.js'

export const adminManagementPermissions = Object.freeze({
  list: 'GET /api/admin/admins', stats: 'GET /api/admin/admins/stats', create: 'POST /api/admin/admins', update: 'PATCH /api/admin/admins/{admin}', password: 'PATCH /api/admin/admins/{admin}/password', status: 'PATCH /api/admin/admins/{admin}/status',
  assigned: 'GET /api/admin/admins/{admin}/permissions', sync: 'PUT /api/admin/admins/{admin}/permissions', catalog: 'GET /api/admin/permissions',
  roleCatalog: 'GET /api/admin/roles', roles: 'PUT /api/admin/admins/{admin}/roles',
})
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const nullableString = value => value === null || typeof value === 'string'
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value))
const nullableDate = value => value === null || date(value)
const count = value => Number.isSafeInteger(value) && value >= 0
const same = (a, b) => String(a) === String(b)
function invalid() { throw new AdminApiError('پاسخ اطلاعات مدیرها کامل نیست. دوباره تلاش کنید.', { code: 'invalid_response' }) }
export function adminPath(id, suffix = '') { if (!validAdminId(id)) throw new Error('شناسه مدیر معتبر نیست.'); return `admins/${id}${suffix ? `/${suffix}` : ''}` }
function permission(value) { return record(value) && validAdminId(value.id) && typeof value.name === 'string' && ['method', 'endpoint', 'description'].every(key => nullableString(value[key])) }
function optionalList(value, validate) {
  return value === undefined || (Array.isArray(value) && value.every(validate))
}
function role(value) {
  return record(value) && validAdminId(value.id) && typeof value.name === 'string'
    && optionalList(value.permissions, permission)
}
function admin(value) {
  return record(value) && validAdminId(value.id)
    && typeof value.name === 'string' && typeof value.email === 'string'
    && typeof value.is_active === 'boolean' && nullableDate(value.created_at) && nullableDate(value.updated_at)
    && optionalList(value.permissions, permission) && optionalList(value.effective_permissions, permission)
    && optionalList(value.roles, role)
}
function pagination(result, validate) {
  const meta = result.meta
  if (!Array.isArray(result.data) || !result.data.every(validate) || new Set(result.data.map(row => String(row.id))).size !== result.data.length || !record(meta)
    || !['current_page', 'last_page', 'per_page'].every(key => Number.isSafeInteger(meta[key]) && meta[key] > 0) || !count(meta.total) || meta.total < result.data.length
    || !['from', 'to'].every(key => meta[key] === null || (Number.isSafeInteger(meta[key]) && meta[key] > 0)) || result.data.length > meta.per_page) invalid()
  return result
}
function queryString(query) { const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value !== '' && value !== undefined && value !== null)); return params.size ? `?${params}` : '' }
export async function listAdmins({ page = 1, per_page = 15 } = {}, { signal } = {}) {
  return pagination(await authorizedAdminRequest(`admins${queryString({ page, per_page })}`, { signal }), admin)
}
export async function readAdminStats({ signal } = {}) {
  const result = await authorizedAdminRequest('admins/stats', { signal })
  if (!record(result.data) || !['total_records', 'current_month_records', 'previous_month_records'].every(key => count(result.data[key])) || typeof result.data.current_month_growth_percent !== 'number' || !Number.isFinite(result.data.current_month_growth_percent)) invalid()
  return result
}
export async function mutateAdmin(id, operation, body, { signal } = {}) {
  const suffix = { update: '', password: 'password', status: 'status', sync: 'permissions', roles: 'roles' }[operation]
  if (operation !== 'create' && suffix === undefined) throw new Error('عملیات مدیر معتبر نیست.')
  const result = await authorizedAdminRequest(operation === 'create' ? 'admins' : adminPath(id, suffix), { method: operation === 'create' ? 'POST' : ['sync', 'roles'].includes(operation) ? 'PUT' : 'PATCH', body, signal, integerFields: ['permission_ids', 'role_ids'] })
  if (typeof result.message !== 'string' || !admin(result.data) || (operation !== 'create' && !same(result.data.id, id))) invalid()
  return result
}
// Never replace a full assignment using only a partial page. Abort on an unstable catalog.
export async function loadAssignments(resource, { signal } = {}) {
  const rows = [], seen = new Set(); let page = 1, total
  while (true) {
    const result = pagination(await authorizedAdminRequest(`${resource}${queryString({ page, per_page: 100 })}`, { signal }), resource === 'roles' ? role : permission)
    if (result.meta.current_page !== page || (total !== undefined && total !== result.meta.total)) invalid()
    total = result.meta.total
    for (const row of result.data) { if (seen.has(String(row.id))) invalid(); seen.add(String(row.id)); rows.push(row) }
    if (page >= result.meta.last_page) break
    if (!result.data.length) invalid()
    page++
  }
  if (rows.length !== total) invalid()
  return { data: rows }
}
