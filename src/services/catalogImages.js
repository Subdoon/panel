import { AdminApiError } from './adminAuth.js'
import { adminPermissions, authorizedAdminRequest } from './adminSession.js'
import { canAccess } from '../utils/permissions.js'
import { validContentImageUrl } from '../utils/contentImage.js'

const path = 'posts/images'
const endpoint = '/api/admin/posts/images'
const permissions = { list: 'GET ' + endpoint, add: 'POST ' + endpoint, delete: 'DELETE ' + endpoint + '/{image}' }
export const catalogImagesMeta = {
  title: 'تصاویر فیلم و سریال',
  subtitle: 'مدیریت کاورها و پوسترها',
  requiredAnyPermissions: [permissions.list, permissions.add],
}
export const catalogImageKinds = [
  { value: 'cover', label: 'کاور' },
  { value: 'thumbnail', label: 'پوستر' },
]
export const canUseCatalogImages = operation => canAccess(adminPermissions.value, permissions[operation])

function checkImage(image) {
  if (!image || !Number.isSafeInteger(image.id) || image.id < 1 || typeof image.name !== 'string'
    || !catalogImageKinds.some(kind => kind.value === image.kind) || !validContentImageUrl(image.url)
    || !Array.isArray(image.variants) || typeof image.in_use !== 'boolean') {
    throw new AdminApiError('مشخصات تصویر در پاسخ سرور کامل نیست.')
  }
  return image
}

export async function listCatalogImages({ kind, q, page }, signal) {
  const params = new URLSearchParams({ page, per_page: 24 })
  if (kind) params.set('kind', kind)
  if (q) params.set('q', q)
  const result = await authorizedAdminRequest(path + '?' + params, { signal })
  if (!Array.isArray(result.data) || !['current_page', 'last_page', 'per_page', 'total'].every(key => Number.isSafeInteger(result.meta?.[key]))) {
    throw new AdminApiError('فهرست تصاویر در پاسخ سرور کامل نیست.')
  }
  result.data.forEach(checkImage)
  return result
}

export async function addCatalogImage({ kind, file, sourceUrl, name }, signal) {
  const body = new FormData()
  body.set('kind', kind)
  if (name) body.set('name', name)
  if (file) body.set('image', file)
  else body.set('source_url', sourceUrl)
  const result = await authorizedAdminRequest(path, { method: 'POST', body, signal })
  return checkImage(result.data)
}

export function deleteCatalogImage(id) {
  return authorizedAdminRequest(path + '/' + id, { method: 'DELETE' })
}

export function catalogImagePreview(image) {
  return image.variants.find(variant => validContentImageUrl(variant?.url))?.url ?? image.url
}
