import { AdminApiError } from './adminAuth.js'
import { authorizedAdminRequest } from './adminSession.js'
import { validAdminId } from '../utils/admins.js'

const resource = 'contact-messages'
const endpoint = '/api/admin/contact-messages/{contactMessage}'
export const contactPermissions = {
  list: 'GET /api/admin/contact-messages',
  show: `GET ${endpoint}`,
  status: `PATCH ${endpoint}/status`,
  remove: `DELETE ${endpoint}`,
}
export const contactRouteMeta = {
  title: 'صندوق پیام‌ها', subtitle: 'پیام‌های فرم تماس با ساب‌دون',
  requiredPermission: contactPermissions.list, loadingLayout: 'inbox',
}
export const contactStatuses = [
  { value: 'new', label: 'جدید' },
  { value: 'in_progress', label: 'در حال پیگیری' },
  { value: 'resolved', label: 'رسیدگی‌شده' },
]

function messagePath(id) {
  if (!validAdminId(id)) throw new Error('شناسهٔ پیام معتبر نیست.')
  return `${resource}/${id}`
}
function invalidResponse() {
  throw new AdminApiError('اطلاعات پیام از سرور کامل دریافت نشد. دوباره تلاش کنید.', { code: 'invalid_response' })
}
function isSummary(row) {
  return row && validAdminId(row.id) && typeof row.title === 'string'
    && contactStatuses.some(item => item.value === row.status)
    && [row.created_at, row.updated_at].every(date => typeof date === 'string' && Number.isFinite(Date.parse(date)))
}
export async function listContactMessages({ page, q, status }, signal) {
  const query = new URLSearchParams({ page, per_page: 15 })
  if (q) query.set('q', q)
  if (status) query.set('status', status)
  const result = await authorizedAdminRequest(`${resource}?${query}`, { signal })
  const { data, meta } = result
  if (!Array.isArray(data) || !data.every(isSummary) || !meta || meta.current_page !== page
    || !Number.isSafeInteger(meta.last_page) || meta.last_page < 1 || meta.per_page !== 15
    || !Number.isSafeInteger(meta.total) || meta.total < data.length) invalidResponse()
  return result
}
export async function readContactMessage(id, signal) {
  const result = await authorizedAdminRequest(messagePath(id), { signal })
  const row = result.data
  if (!isSummary(row) || String(row.id) !== String(id) || typeof row.telegram_id !== 'string'
    || typeof row.body !== 'string') invalidResponse()
  return result
}
export async function updateContactStatus(id, status) {
  if (!contactStatuses.some(item => item.value === status)) throw new Error('وضعیت پیام معتبر نیست.')
  const result = await authorizedAdminRequest(`${messagePath(id)}/status`, { method: 'PATCH', body: { status } })
  if (typeof result.message !== 'string') invalidResponse()
}
export async function deleteContactMessage(id) {
  const result = await authorizedAdminRequest(messagePath(id), { method: 'DELETE' })
  if (typeof result.message !== 'string') invalidResponse()
}
