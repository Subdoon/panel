import { AdminApiError } from './adminAuth.js'
import { authorizedAdminRequest } from './adminSession.js'
import { isBlogAssetId } from '../utils/blogHtml.js'

// Method and path keys match the SubDoon admin contract.
export const blogPermissions = Object.freeze({
  ...Object.fromEntries(['posts', 'categories', 'series', 'comments', 'reminders', 'assets'].map(resource => [`${resource}.index`, `GET /api/admin/blog/${resource}`])),
  ...Object.fromEntries(['posts', 'categories', 'series'].flatMap(resource => [
    [`${resource}.store`, `POST /api/admin/blog/${resource}`],
    [`${resource}.show`, `GET /api/admin/blog/${resource}/{id}`],
    [`${resource}.update`, `PUT /api/admin/blog/${resource}/{id}`],
  ])),
  'categories.destroy': 'DELETE /api/admin/blog/categories/{id}',
  'series.destroy': 'DELETE /api/admin/blog/series/{id}',
  'posts.publish': 'POST /api/admin/blog/posts/{id}/publish',
  'posts.archive': 'POST /api/admin/blog/posts/{id}/archive',
  'posts.restore': 'POST /api/admin/blog/posts/{id}/restore',
  'posts.settings': 'PUT /api/admin/blog/posts/{id}/settings',
  'posts.preview': 'GET /api/admin/blog/posts/{id}/preview',
  'posts.revisions': 'GET /api/admin/blog/posts/{id}/revisions',
  'reminders.resolve': 'PUT /api/admin/blog/posts/{id}/review-completed',
  'comments.show': 'GET /api/admin/blog/comments/{id}',
  'comments.moderate': 'PUT /api/admin/blog/comments/{id}',
  'comments.reply': 'POST /api/admin/blog/comments/{id}/replies',
  'comments.history': 'GET /api/admin/blog/comments/{id}/history',
  'assets.store': 'POST /api/admin/blog/assets',
  'assets.show': 'GET /api/admin/blog/assets/{asset}',
  'assets.thumbnail': 'GET /api/admin/blog/assets/{asset}/thumbnail',
  'assets.variant': 'GET /api/admin/blog/assets/{asset}/variants/{variant}',
  'assets.metadata': 'GET /api/admin/blog/assets/{asset}/metadata',
})
const listFilters = {
  posts: ['q', 'category_id', 'series_id', 'tag', 'status'], categories: [], series: [],
  comments: ['status', 'post_id', 'parent_id', 'unanswered'], reminders: [], assets: ['q'], revisions: [], history: [],
}
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const id = value => Number.isSafeInteger(value) && value > 0
const count = value => Number.isSafeInteger(value) && value >= 0
const nullableText = value => value === null || typeof value === 'string'
const date = value => value === null || typeof value === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value))
function invalid() { throw new AdminApiError('پاسخ بلاگ کامل یا معتبر نیست.', { code: 'invalid_response' }) }
function idPath(resource, value) {
  if (!['posts', 'categories', 'series', 'comments'].includes(resource) || !/^[1-9]\d*$/.test(String(value)) || !id(Number(value))) throw new Error('شناسهٔ بلاگ معتبر نیست.')
  return `blog/${resource}/${value}`
}
function validDocument(value) {
  return object(value) && ['title', 'slug', 'body_html'].every(key => typeof value[key] === 'string')
    && ['category_ids', 'related_ids'].every(key => Array.isArray(value[key]) && value[key].every(id))
    && ['tags', 'key_points'].every(key => Array.isArray(value[key]) && value[key].every(item => typeof item === 'string'))
    && ['featured_asset_id', 'thumbnail_asset_id', 'social_asset_id'].every(key => value[key] === null || isBlogAssetId(value[key]))
    && (object(value.toc_overrides) || Array.isArray(value.toc_overrides) && value.toc_overrides.length === 0)
}
function validAsset(value) {
  return object(value) && isBlogAssetId(value.id) && typeof value.alt === 'string' && nullableText(value.caption)
    && id(value.width) && id(value.height) && value.mime_type === 'image/webp' && (value.created_at === undefined || date(value.created_at))
    && Array.isArray(value.variants) && value.variants.every(item => object(item) && ['main', 'thumbnail', 'small', 'medium', 'large'].includes(item.name) && id(item.width) && id(item.height) && id(item.bytes))
}
function validRecord(resource, value) {
  if (!object(value) || !id(value.id) || !count(value.lock_version)) return false
  if (resource === 'comments') return typeof value.body === 'string' && typeof value.name === 'string' && id(value.post_id)
    && (value.parent_id === null || id(value.parent_id)) && [1, 2, 3].includes(value.depth)
    && ['pending', 'approved', 'rejected', 'spam'].includes(value.status) && typeof value.is_staff === 'boolean'
    && nullableText(value.email) && nullableText(value.rejection_reason) && date(value.created_at)
  if (resource === 'posts') return validDocument(value.draft) && ['draft', 'scheduled', 'published', 'archived'].includes(value.status)
    && (value.published === null || validDocument(value.published)) && (value.scheduled_document === null || validDocument(value.scheduled_document))
    && ['scheduled_at', 'review_due_at', 'published_at', 'updated_at'].every(key => date(value[key]))
    && typeof value.title === 'string' && typeof value.comments_open === 'boolean'
    && Array.isArray(value.unavailable_related_ids) && value.unavailable_related_ids.every(id)
    && [value.thumbnail, value.featured_image].every(item => item === null || validAsset(item))
  if (typeof value.title !== 'string' || typeof value.slug !== 'string' || typeof value.is_active !== 'boolean') return false
  return resource === 'series' ? nullableText(value.description)
    : object(value.document) && typeof value.document.title === 'string' && typeof value.document.slug === 'string' && typeof value.document.body_html === 'string'
      && (value.parent_id === null || id(value.parent_id)) && count(value.sort_order)
}
function record(result, resource, expectedId) {
  if (!validRecord(resource, result?.data) || expectedId && result.data.id !== Number(expectedId)) invalid()
  return result.data
}
function validRow(resource, value) {
  if (resource === 'assets') return validAsset(value)
  if (resource === 'reminders') return object(value) && id(value.id) && id(value.post_id) && count(value.post_lock_version) && date(value.due_at)
  if (resource === 'revisions') return object(value) && id(value.id) && validDocument(value.document) && ['draft', 'published', 'restored'].includes(value.kind) && date(value.created_at)
  if (resource === 'history') return object(value) && id(value.id) && typeof value.event === 'string' && object(value.changes) && date(value.created_at)
  return validRecord(resource, value)
}
export async function listBlog(resource, { page = 1, perPage = 20, filters = {}, parentId } = {}) {
  if (!Object.hasOwn(listFilters, resource) || !id(page) || !id(perPage) || perPage > 100) throw new Error('فهرست بلاگ معتبر نیست.')
  const path = resource === 'revisions' ? `${idPath('posts', parentId)}/revisions` : resource === 'history' ? `${idPath('comments', parentId)}/history` : `blog/${resource}`
  const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
  for (const key of listFilters[resource]) {
    const value = filters[key]
    if (value !== '' && value !== null && value !== undefined) query.set(key, typeof value === 'boolean' ? (value ? '1' : '0') : String(value))
  }
  const result = await authorizedAdminRequest(`${path}?${query}`), meta = result?.meta
  if (!Array.isArray(result?.data) || !object(meta) || !['current_page', 'last_page', 'per_page'].every(key => id(meta[key])) || !count(meta.total)
    || !['from', 'to'].every(key => meta[key] === null || id(meta[key])) || !result.data.every(row => validRow(resource, row))) invalid()
  return result
}
export async function getBlog(resource, value) { return record(await authorizedAdminRequest(idPath(resource, value)), resource, value) }
export async function saveBlog(resource, value, body) {
  if (!['posts', 'categories', 'series'].includes(resource)) throw new Error('نوع محتوا معتبر نیست.')
  return record(await authorizedAdminRequest(value ? idPath(resource, value) : `blog/${resource}`, { method: value ? 'PUT' : 'POST', body }), resource, value)
}
export async function deleteBlog(resource, value, version) {
  if (!['categories', 'series'].includes(resource) || !count(version)) throw new Error('حذف محتوا معتبر نیست.')
  const result = await authorizedAdminRequest(idPath(resource, value), { method: 'DELETE', body: { lock_version: version } })
  if (typeof result.message !== 'string') invalid()
  return result
}
export async function changeBlogPost(value, action, body) {
  const methods = { publish: 'POST', archive: 'POST', restore: 'POST', settings: 'PUT', 'review-completed': 'PUT' }
  if (!Object.hasOwn(methods, action)) throw new Error('عملیات بلاگ معتبر نیست.')
  return record(await authorizedAdminRequest(`${idPath('posts', value)}/${action}`, { method: methods[action], body }), 'posts', value)
}
export async function previewBlogPost(value) { return record(await authorizedAdminRequest(`${idPath('posts', value)}/preview`), 'posts', value) }
export async function moderateBlogComment(value, body) { return record(await authorizedAdminRequest(idPath('comments', value), { method: 'PUT', body }), 'comments', value) }
export async function replyBlogComment(value, body) { return record(await authorizedAdminRequest(`${idPath('comments', value)}/replies`, { method: 'POST', body }), 'comments') }
export async function uploadBlogAsset(file, { alt, caption = '', crop } = {}) {
  const body = new FormData()
  body.append('image', file); body.append('alt', alt)
  if (caption) body.append('caption', caption)
  if (crop) for (const key of ['x', 'y', 'width', 'height']) body.append(`crop[${key}]`, String(crop[key]))
  const result = await authorizedAdminRequest('blog/assets', { method: 'POST', body })
  if (!validAsset(result?.data)) invalid()
  return result.data
}
export function readBlogAsset(value, variant = 'thumbnail') {
  if (!isBlogAssetId(value) || !['main', 'thumbnail', 'small', 'medium', 'large'].includes(variant)) throw new Error('تصویر معتبر نیست.')
  const suffix = variant === 'main' ? '' : variant === 'thumbnail' ? '/thumbnail' : `/variants/${variant}`
  return authorizedAdminRequest(`blog/assets/${value}${suffix}`, { responseType: 'webp' })
}
export async function getBlogAsset(value) {
  if (!isBlogAssetId(value)) throw new Error('شناسهٔ تصویر معتبر نیست.')
  const result = await authorizedAdminRequest(`blog/assets/${value}/metadata`)
  if (!validAsset(result?.data) || result.data.id !== value) invalid()
  return result.data
}
