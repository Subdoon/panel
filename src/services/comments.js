import { authorizedAdminRequest } from './adminSession.js'
import { AdminApiError } from './adminAuth.js'
import { validAdminId as id } from '../utils/admins.js'

export const commentPermissions = Object.freeze({
  list: 'GET /api/admin/comments', create: 'POST /api/admin/comments',
  show: 'GET /api/admin/comments/{comment}', update: 'PATCH /api/admin/comments/{comment}',
  status: 'PATCH /api/admin/comments/{comment}/status', delete: 'DELETE /api/admin/comments/{comment}',
})
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
function invalidResponse() {
  throw new AdminApiError('اطلاعات دیدگاه از سرور کامل دریافت نشد. دوباره تلاش کنید.', { code: 'invalid_response' })
}
const nullableId = value => value === null || id(value)
const status = value => ['pending', 'approved', 'rejected'].includes(value)
const date = value => value === null || typeof value === 'string' && Number.isFinite(Date.parse(value))
const rate = value => value === null || typeof value === 'number' && Number.isFinite(value) || typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value)
function validComment(item) {
  return record(item) && id(item.id) && id(item.post_id)
    && ['parent_id', 'user_id', 'admin_id'].every(key => nullableId(item[key]))
    && typeof item.body === 'string' && status(item.status) && typeof item.is_spoiler === 'boolean'
    && (item.mobo_rate === null || Number.isInteger(item.mobo_rate) && item.mobo_rate >= 1 && item.mobo_rate <= 5)
    && ['child_count', 'likes_count', 'dislikes_count'].every(key => Number.isSafeInteger(item[key]) && item[key] >= 0)
    && ['created_at', 'updated_at'].every(key => date(item[key]))
    && (item.author === null || record(item.author)
      && (item.author.type === 'guest' ? item.author.id === null : ['user', 'admin'].includes(item.author.type) && id(item.author.id))
      && (item.author.name === null || typeof item.author.name === 'string')
      && (item.author.email === null || typeof item.author.email === 'string'))
    && (item.post === undefined || item.post === null || record(item.post) && id(item.post.id)
      && String(item.post.id) === String(item.post_id) && typeof item.post.title === 'string' && typeof item.post.slug === 'string' && rate(item.post.mobo_rate))
    && (item.parent === undefined || item.parent === null || record(item.parent) && id(item.parent.id)
      && String(item.parent.id) === String(item.parent_id) && typeof item.parent.body === 'string' && status(item.parent.status))
}
function path(value) {
  if (value === null) return 'comments'
  if (!id(value)) throw new Error('شناسه کامنت معتبر نیست.')
  return `comments/${value}`
}
export async function listComments({ page = 1, per_page = 15, q = '', status = '', post_id = '', user_id = '' } = {}, { signal } = {}) {
  const query = new URLSearchParams({ page: String(page), per_page: String(per_page) })
  for (const [key, value] of Object.entries({ q: q.trim(), status, post_id, user_id })) if (value !== '') query.set(key, String(value))
  const result = await authorizedAdminRequest(`comments?${query}`, { signal })
  const { meta } = result
  if (!Array.isArray(result.data) || !record(meta) || meta.current_page !== page || meta.per_page !== per_page
    || !Number.isSafeInteger(meta.last_page) || meta.last_page < 1 || !Number.isSafeInteger(meta.total)
    || meta.total < result.data.length || result.data.length > meta.per_page || !result.data.every(validComment)
    || new Set(result.data.map(item => String(item.id))).size !== result.data.length
    || !['from', 'to'].every(key => result.meta[key] === null || Number.isSafeInteger(result.meta[key]) && result.meta[key] > 0)
    || (result.data.length > 0 && (result.meta.from === null || result.meta.to === null || result.meta.to < result.meta.from || result.meta.to > result.meta.total))
    || (result.data.length === 0 && (result.meta.from !== null || result.meta.to !== null))) invalidResponse()
  return result
}
export async function readComment(id, { signal } = {}) {
  if (id === null) throw new Error('شناسه کامنت معتبر نیست.')
  const result = await authorizedAdminRequest(path(id), { signal })
  if (!validComment(result?.data) || String(result.data.id) !== String(id)) invalidResponse()
  return result
}
async function mutate(id, body, suffix = '') {
  const result = await authorizedAdminRequest(path(id) + suffix, {
    method: id === null ? 'POST' : 'PATCH', body, integerFields: ['post_id', 'parent_id'],
  })
  if (!validComment(result?.data) || typeof result.message !== 'string' || id !== null && String(result.data.id) !== String(id)) invalidResponse()
  return result
}
export const saveComment = (id, body) => mutate(id, body)
export function updateCommentStatus(id, value) {
  if (!status(value) || id === null) throw new Error('وضعیت کامنت معتبر نیست.')
  return mutate(id, { status: value }, '/status')
}
export async function deleteComment(id) {
  if (id === null) throw new Error('شناسه کامنت معتبر نیست.')
  const result = await authorizedAdminRequest(path(id), { method: 'DELETE' })
  if (typeof result?.message !== 'string') invalidResponse()
  return result
}
