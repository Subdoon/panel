import { AdminApiError } from './adminAuth.js'
import { adminPermissions, authorizedAdminRequest } from './adminSession.js'
import { canAccess } from '../utils/permissions.js'

const root = 'blog/assets'
const endpoint = '/api/admin/blog/assets'
const permissions = {
  list: `GET ${endpoint}`,
  upload: `POST ${endpoint}`,
  rename: `PATCH ${endpoint}/{asset}`,
  delete: `DELETE ${endpoint}/{asset}`,
  metadata: `GET ${endpoint}/{asset}/metadata`,
  main: `GET ${endpoint}/{asset}`,
  thumbnail: `GET ${endpoint}/{asset}/thumbnail`,
  variant: `GET ${endpoint}/{asset}/variants/{variant}`,
}
export const imageLibraryMeta = {
  title: 'کتابخانه تصاویر', subtitle: 'مدیریت تصاویر بلاگ ساب‌دون', loadingLayout: 'images',
  requiredAnyPermissions: [permissions.list, permissions.upload],
}
export const variantLabels = { main: 'اصلی', thumbnail: 'بندانگشتی', small: 'کوچک', medium: 'متوسط', large: 'بزرگ' }
export function canUseImages(operation) {
  return canAccess(adminPermissions.value, permissions[operation])
}
function assetPath(id) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new Error('شناسهٔ تصویر معتبر نیست.')
  return `${root}/${id}`
}
function checkAsset(asset) {
  assetPath(asset?.id)
  if (!Array.isArray(asset.variants) || typeof asset.alt !== 'string' || typeof asset.title !== 'string') {
    throw new AdminApiError('مشخصات تصویر در پاسخ سرور کامل نیست.')
  }
  return asset
}
export async function listImages({ page, perPage, q }, signal) {
  const params = new URLSearchParams({ page, per_page: perPage })
  if (q) params.set('q', q)
  const result = await authorizedAdminRequest(`${root}?${params}`, { signal })
  if (!Array.isArray(result.data) || !['current_page', 'last_page', 'per_page', 'total'].every(key => Number.isSafeInteger(result.meta?.[key]))) {
    throw new AdminApiError('فهرست تصاویر در پاسخ سرور کامل نیست.')
  }
  result.data.forEach(checkAsset)
  return result
}
export async function renameImage(id, title) {
  const { data } = await authorizedAdminRequest(assetPath(id), { method: 'PATCH', body: { title } })
  return checkAsset(data)
}
export function deleteImage(id) {
  return authorizedAdminRequest(assetPath(id), { method: 'DELETE' })
}
export async function imageMetadata(id, signal) {
  const { data } = await authorizedAdminRequest(`${assetPath(id)}/metadata`, { signal })
  return { data: checkAsset(data) }
}
// Private files always come from a documented admin path on the configured API.
export function imageSources(asset) {
  const sources = []
  const variants = asset.variants || []
  for (const name of Object.keys(variantLabels)) {
    const variant = variants.find(item => item.name === name)
    let suffix
    if (name === 'main' && canUseImages('main')) suffix = ''
    else if (name === 'thumbnail' && canUseImages('thumbnail')) suffix = '/thumbnail'
    else if (variant && canUseImages('variant')) suffix = `/variants/${name}`
    else continue
    sources.push({ ...variant, name, path: assetPath(asset.id) + suffix, label: variantLabels[name] })
  }
  return sources
}
export function readImage(source, signal) {
  return authorizedAdminRequest(source.path, { signal, responseType: 'webp' })
}
export async function uploadImage({ file, alt, caption, crop }) {
  const body = new FormData()
  body.set('image', file)
  body.set('alt', alt.trim())
  if (caption.trim()) body.set('caption', caption.trim())
  if (crop) for (const [key, value] of Object.entries(crop)) body.set(`crop[${key}]`, String(value))
  const { data } = await authorizedAdminRequest(root, { method: 'POST', body })
  return checkAsset(data)
}
