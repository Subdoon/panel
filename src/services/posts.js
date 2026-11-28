import { AdminApiError } from './adminAuth.js'
import { authorizedAdminRequest } from './adminSession.js'
import { normalizeImdbId, normalizePostFilters, PostFilterError, postStatuses, postTypes } from '../utils/posts.js'
import { postRelationOptions } from '../utils/postEditor.js'

export const postPermissions = Object.freeze({ list: 'GET /api/admin/posts', stats: 'GET /api/admin/posts/stats', show: 'GET /api/admin/posts/{post}', create: 'POST /api/admin/posts', createFromImdb: 'POST /api/admin/posts/from-imdb', engagement: 'GET /api/admin/posts/{post}/engagement', assignAge: 'PUT /api/admin/posts/{post}/age-rating', clearAge: 'DELETE /api/admin/posts/{post}/age-rating', update: 'PATCH /api/admin/posts/{post}' })
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const count = value => Number.isSafeInteger(value) && value >= 0
const id = value => (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) || (typeof value === 'string' && /^[1-9]\d*$/.test(value))
const nullableString = value => value === null || typeof value === 'string'
const nullableDate = value => value === null || (typeof value === 'string' && Number.isFinite(Date.parse(value)))
// OpenAPI declares numbers; the current Post model serializes decimal:1 casts as strings.
// Accept both wire representations without changing the returned value.
const nullableRate = value => value === null || (typeof value === 'number' && Number.isFinite(value))
  || (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value)))
function validPost(post) {
  return record(post) && id(post.id) && typeof post.title === 'string' && typeof post.slug === 'string'
    && ['imdb_id', 'title_fa', 'title_original'].every(key => nullableString(post[key]))
    && nullableRate(post.imdb_rate) && (post.mobo_rate === undefined || nullableRate(post.mobo_rate))
    && Array.isArray(post.search_aliases) && post.search_aliases.every(alias => typeof alias === 'string')
    && (post.release_year === null || Number.isInteger(post.release_year))
    && postTypes.some(type => type.value === post.post_type) && postStatuses.some(status => status.value === post.status)
    && ['created_at', 'updated_at'].every(key => nullableDate(post[key]))
    && ['genres', 'countries', 'languages', 'streaming_channels', 'cast'].every(key => post[key] === undefined || (Array.isArray(post[key]) && post[key].every(item => record(item) && id(item.id) && typeof item.name === 'string')))
    && (post.cast === undefined || post.cast.every(item => (item.character_name === undefined || nullableString(item.character_name)) && (item.episode_count === undefined || item.episode_count === null || (Number.isInteger(item.episode_count) && item.episode_count >= 0))))
    && (post.age_rating === undefined || post.age_rating === null || (record(post.age_rating) && typeof post.age_rating.name === 'string'))
}
function invalidResponse() { throw new AdminApiError('پاسخ اطلاعات پست‌ها کامل نیست. دوباره تلاش کنید.', { code: 'invalid_response' }) }

export async function listPosts(filters, { signal } = {}) {
  const values = normalizePostFilters(filters)
  const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value !== '').map(([key, value]) => [key, String(value)]))
  const result = await authorizedAdminRequest(`posts?${query}`, { signal })
  const meta = result.meta
  if (!Array.isArray(result.data) || !result.data.every(validPost) || !record(meta)
    || !['current_page', 'last_page', 'per_page'].every(key => count(meta[key]) && meta[key] > 0) || !count(meta.total)
    || !['from', 'to'].every(key => meta[key] === null || (count(meta[key]) && meta[key] > 0))
    || meta.per_page !== values.per_page || meta.current_page !== values.page || result.data.length > meta.per_page
    || (result.data.length > 0 && (meta.from === null || meta.to === null || meta.to < meta.from || meta.to > meta.total))
    || (result.data.length === 0 && (meta.from !== null || meta.to !== null))) invalidResponse()
  return result
}

export async function readPostStats({ signal } = {}) {
  const result = await authorizedAdminRequest('posts/stats', { signal })
  if (!record(result.data) || !['total_records', 'current_month_records', 'previous_month_records'].every(key => count(result.data[key]))
    || typeof result.data.current_month_growth_percent !== 'number' || !Number.isFinite(result.data.current_month_growth_percent)) invalidResponse()
  return result
}

export async function readPost(postId, { signal } = {}) {
  if (!id(postId)) throw new Error('شناسه پست معتبر نیست.')
  const result = await authorizedAdminRequest(`posts/${postId}`, { signal })
  if (!validPost(result.data) || String(result.data.id) !== String(postId)) invalidResponse()
  return result
}

export async function savePost(postId, body, { signal } = {}) {
  if (postId !== null && !id(postId)) throw new Error('شناسه پست معتبر نیست.')
  const result = await authorizedAdminRequest(postId === null ? 'posts' : `posts/${postId}`, { method: postId === null ? 'POST' : 'PATCH', body, signal, integerFields: ['age_rating_id'] })
  if (!validPost(result.data) || typeof result.message !== 'string' || (postId !== null && String(result.data.id) !== String(postId))) invalidResponse()
  return result
}

export async function createPostFromImdb(values, { signal } = {}) {
  const body = { imdb_id: normalizeImdbId(values.imdb_id), status: values.status ?? 'draft' }
  if (!postStatuses.some(option => option.value === body.status)) throw new PostFilterError({ status: 'وضعیت انتشار معتبر نیست.' })
  const result = await authorizedAdminRequest('posts/from-imdb', { method: 'POST', body, signal })
  if (!validPost(result.data) || typeof result.message !== 'string') invalidResponse()
  return result
}

export const refreshPostSubtitlesPermission = 'POST /api/admin/posts/{post}/subtitles/refresh'

export async function refreshPostSubtitles(postId, { signal } = {}) {
  if (!id(postId)) throw new Error('شناسه پست معتبر نیست.')
  const result = await authorizedAdminRequest(`posts/${postId}/subtitles/refresh`, { method: 'POST', signal })
  if (typeof result.message !== 'string' || !result.message.trim()) invalidResponse()
  return result
}

export const refreshPostPermission = 'POST /api/admin/posts/{post}/refresh-from-imdb'
export async function refreshPostFromImdb(postId, imdbId, { signal } = {}) {
  if (!id(postId)) throw new Error('شناسه پست معتبر نیست.')
  const body = imdbId?.trim() ? { imdb_id: normalizeImdbId(imdbId) } : {}
  const result = await authorizedAdminRequest(`posts/${postId}/refresh-from-imdb`, { method: 'POST', body, signal })
  if (!validPost(result.data) || String(result.data.id) !== String(postId) || typeof result.message !== 'string') invalidResponse()
  return result
}

export const postRelationPermission = (key, remove = false) => {
  const option = postRelationOptions.find(item => item.key === key)
  if (!option) return ''
  const path = `/api/admin/posts/{post}/${option.endpoint}`
  return remove ? `DELETE ${path}/{${option.parameter}}` : `PUT ${path}`
}

export async function syncPostRelation(postId, key, body, { removeId = null, signal } = {}) {
  const option = postRelationOptions.find(item => item.key === key)
  if (!id(postId) || !option || (removeId !== null && !id(removeId))) throw new Error('رابطه یا شناسه پست معتبر نیست.')
  const path = `posts/${postId}/${option.endpoint}`
  const result = removeId === null
    ? await authorizedAdminRequest(path, { method: 'PUT', body, signal, integerFields: key === 'cast' ? ['id'] : [option.field] })
    : await authorizedAdminRequest(`${path}/${removeId}`, { method: 'DELETE', signal })
  if (!validPost(result.data) || String(result.data.id) !== String(postId) || !Array.isArray(result.data[key])
    || !result.data[key].every(item => record(item) && id(item.id) && typeof item.name === 'string') || typeof result.message !== 'string') invalidResponse()
  return result
}

export async function savePostAge(postId, ageId) {
  if (!id(postId) || (ageId !== null && !id(ageId))) throw new Error('شناسهٔ پست یا رده سنی معتبر نیست.')
  const options = ageId === null ? { method: 'DELETE' } : { method: 'PUT', body: { age_rating_id: ageId }, integerFields: ['age_rating_id'] }
  const result = await authorizedAdminRequest(`posts/${postId}/age-rating`, options)
  if (!validPost(result.data) || String(result.data.id) !== String(postId) || !Object.hasOwn(result.data, 'age_rating') || typeof result.message !== 'string') invalidResponse()
  return result
}

export async function readPostEngagement(postId, signal) {
  if (!id(postId)) throw new Error('شناسه پست معتبر نیست.')
  const result = await authorizedAdminRequest(`posts/${postId}/engagement`, { signal })
  if (!['total_views', 'unique_views', 'total_downloads', 'unique_downloaders'].every(key => count(result.data?.[key]))) invalidResponse()
  return result
}
