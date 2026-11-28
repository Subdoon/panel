import { AdminApiError } from './adminAuth.js'
import { authorizedAdminRequest } from './adminSession.js'

export const seasonPermissions = {
  list: 'GET /api/admin/posts/{post}/subtitle-seasons',
  update: 'PATCH /api/admin/posts/{post}/subtitle-seasons/{season}',
}
function path(postId) {
  if (!/^[1-9]\d*$/.test(String(postId))) throw new Error('شناسه پست معتبر نیست.')
  return `posts/${postId}/subtitle-seasons`
}
const statuses = ['open', 'ended', 'unknown']
const episodeList = values => Array.isArray(values) && values.every(Number.isSafeInteger)
function validSeason(row) {
  return row && Number.isSafeInteger(row.number) && row.number >= 0
    && statuses.includes(row.automatic) && statuses.includes(row.effective) && ['auto', 'open', 'ended'].includes(row.override)
    && (row.checked_at === null || typeof row.checked_at === 'string')
    && episodeList(row.expected_episodes) && row.coverage && typeof row.coverage === 'object'
    && Object.values(row.coverage).every(episodeList)
}
function invalid() { throw new AdminApiError('پاسخ اطلاعات فصل‌ها کامل نیست.') }

export async function readPostSeasons(postId, signal) {
  const result = await authorizedAdminRequest(path(postId), { signal })
  if (!Array.isArray(result.data) || !result.data.every(validSeason)) invalid()
  return result
}
export async function updateSeason(postId, number, body, signal) {
  if (!Number.isSafeInteger(number) || number < 0 || number > 65535) throw new Error('شمارهٔ فصل معتبر نیست.')
  const result = await authorizedAdminRequest(`${path(postId)}/${number}`, { method: 'PATCH', body, signal })
  if (!validSeason(result.data) || result.data.number !== number || typeof result.message !== 'string') invalid()
  return result.data
}
