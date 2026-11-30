import { authorizedAdminRequest } from './adminSession.js'
import { AdminApiError } from './adminAuth.js'
import { validAdminId as id } from '../utils/admins.js'

export const pageFooterPermissions = Object.freeze({
  list: 'GET /api/admin/page-footers', show: 'GET /api/admin/page-footers/{pageFooter}',
  create: 'POST /api/admin/page-footers', update: 'PATCH /api/admin/page-footers/{pageFooter}',
  delete: 'DELETE /api/admin/page-footers/{pageFooter}',
})
const count = value => Number.isSafeInteger(value) && value >= 0
const date = value => value === null || typeof value === 'string' && Number.isFinite(Date.parse(value))
const target = item => item && id(item.id) && typeof item.url === 'string' && ['exact', 'prefix'].includes(item.match_type) && date(item.created_at) && date(item.updated_at)
const footer = item => item && id(item.id) && typeof item.title === 'string' && (item.description === null || typeof item.description === 'string')
  && typeof item.content === 'string' && ['draft', 'published'].includes(item.status) && count(item.sort_order) && count(item.targets_count)
  && Array.isArray(item.targets) && item.targets.every(target) && item.targets_count === item.targets.length && date(item.created_at) && date(item.updated_at)
function path(footerId) {
  if (!id(footerId)) throw new Error('شناسه پاورقی معتبر نیست.')
  return `page-footers/${footerId}`
}
function invalidResponse() {
  throw new AdminApiError('اطلاعات پاورقی از سرور کامل دریافت نشد. دوباره تلاش کنید.', { code: 'invalid_response' })
}
export async function listPageFooters({ page = 1, per_page = 15, search = '', status = '', target_url = '', match_type = '' } = {}, { signal } = {}) {
  const query = new URLSearchParams({ page: String(page), per_page: String(per_page) })
  for (const [key, value] of Object.entries({ search, status, target_url, match_type })) if (value.trim()) query.set(key, value.trim())
  const result = await authorizedAdminRequest(`page-footers?${query}`, { signal })
  const { data, meta } = result
  if (!Array.isArray(data) || !meta || meta.current_page !== page || meta.per_page !== per_page
    || !count(meta.last_page) || meta.last_page < 1 || !count(meta.total)
    || data.length > per_page || data.length > meta.total || !data.every(footer)
    || new Set(data.map(item => String(item.id))).size !== data.length
    || (data.length ? !count(meta.from) || meta.from < 1 || meta.to !== meta.from + data.length - 1 || meta.to > meta.total
      : meta.from !== null || meta.to !== null)) invalidResponse()
  return result
}
export async function readPageFooter(footerId, { signal } = {}) {
  const result = await authorizedAdminRequest(path(footerId), { signal })
  if (!footer(result.data) || String(result.data.id) !== String(footerId)) invalidResponse()
  return result
}
export async function savePageFooter(footerId, body) {
  const create = footerId === null
  const result = await authorizedAdminRequest(create ? 'page-footers' : path(footerId), { method: create ? 'POST' : 'PATCH', body })
  if (!footer(result.data) || !create && String(result.data.id) !== String(footerId) || typeof result.message !== 'string') invalidResponse()
  return result
}
export async function deletePageFooter(footerId) {
  const result = await authorizedAdminRequest(path(footerId), { method: 'DELETE' })
  if (typeof result.message !== 'string') invalidResponse()
  return result
}
