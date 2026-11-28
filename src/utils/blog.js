import { normalizeDigits } from './digits.js'
import { isBlogAssetId } from './blogHtml.js'

export const postStatuses = [{ value: 'draft', label: 'پیش‌نویس' }, { value: 'scheduled', label: 'زمان‌بندی‌شده' }, { value: 'published', label: 'منتشرشده' }, { value: 'archived', label: 'بایگانی‌شده' }]
export const blogCommentStatuses = [{ value: 'pending', label: 'در انتظار بررسی' }, { value: 'approved', label: 'تأییدشده' }, { value: 'rejected', label: 'ردشده' }, { value: 'spam', label: 'هرزنامه' }]
export const blogStatusLabel = value => [...postStatuses, ...blogCommentStatuses, { value: 'restored', label: 'بازیابی‌شده' }].find(item => item.value === value)?.label || 'نامشخص'
export const isBlogVersionConflict = error => error?.status === 409 && error?.code === 'version_conflict'
const common = { title: '', slug: '', summary: '', body_html: '', featured_asset_id: null, thumbnail_asset_id: null, social_asset_id: null, seo_title: '', seo_description: '', indexable: true }
export function blogDraft(resource, record = null) {
  const defaults = resource === 'posts' ? { ...common, author_name: '', primary_category_id: null, category_ids: [], tags: [], related_mode: 'auto', related_ids: [], related_fill: false, key_points: [], series_id: null, series_position: 1, toc_overrides: {} }
    : resource === 'categories' ? { ...common, parent_id: null, is_active: true, sort_order: 0 }
      : { title: '', slug: '', description: '', is_active: true }
  const source = resource === 'posts' ? record?.draft : resource === 'categories' ? record?.document : record
  return Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, JSON.parse(JSON.stringify(source?.[key] ?? record?.[key] ?? value))]))
}
export function blogIds(text) { return normalizeDigits(text).split(/[,،\s]+/u).filter(Boolean).map(Number) }
export function validateBlogDraft(resource, draft) {
  const errors = {}
  const fail = (key, message) => { errors[key] = [message] }
  if (!draft.title.trim() || [...draft.title].length > 255) fail('title', 'عنوان را با حداکثر ۲۵۵ نویسه وارد کنید.')
  if (!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(draft.slug) || [...draft.slug].length > 180) fail('slug', 'نامک باید از حروف، عدد و خط تیره تشکیل شود؛ حداکثر ۱۸۰ نویسه.')
  for (const [key, max] of Object.entries({ summary: 1000, body_html: 200000, seo_title: 255, seo_description: 1000, author_name: 150, description: 5000 })) {
    if (typeof draft[key] === 'string' && [...draft[key]].length > max) fail(key, 'طول این مقدار بیش از حد مجاز است.')
  }
  for (const key of ['featured_asset_id', 'thumbnail_asset_id', 'social_asset_id']) if (draft[key] && !isBlogAssetId(draft[key])) fail(key, 'شناسهٔ UUID تصویر معتبر نیست.')
  for (const key of ['parent_id', 'primary_category_id', 'series_id']) if (draft[key] !== null && draft[key] !== undefined && draft[key] !== '') {
    const value = normalizeDigits(String(draft[key]))
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) fail(key, 'شناسه باید عدد صحیح مثبت باشد.')
  }
  for (const [key, max] of [['category_ids', 20], ['related_ids', 6]]) if (draft[key] && (draft[key].length > max || draft[key].some(id => !Number.isSafeInteger(id) || id < 1) || new Set(draft[key]).size !== draft[key].length)) fail(key, `حداکثر ${max === 6 ? '۶' : '۲۰'} شناسهٔ مثبت و غیرتکراری وارد کنید.`)
  if (draft.tags && (draft.tags.length > 20 || draft.tags.some(tag => [...tag].length > 60) || new Set(draft.tags).size !== draft.tags.length)) fail('tags', 'حداکثر ۲۰ برچسب غیرتکراری، هر کدام تا ۶۰ نویسه مجاز است.')
  if (draft.key_points && (draft.key_points.length > 20 || draft.key_points.some(item => [...item].length > 500))) fail('key_points', 'حداکثر ۲۰ نکته، هر کدام تا ۵۰۰ نویسه مجاز است.')
  for (const [key, min] of [['sort_order', 0], ['series_position', 1]]) if (draft[key] !== undefined && (!Number.isSafeInteger(Number(normalizeDigits(String(draft[key])))) || Number(normalizeDigits(String(draft[key]))) < min)) fail(key, 'عدد صحیح در بازهٔ مجاز وارد کنید.')
  if (resource === 'posts') {
    if (!['auto', 'manual'].includes(draft.related_mode)) fail('related_mode', 'روش انتخاب مقاله‌های مرتبط معتبر نیست.')
    const overrides = draft.toc_overrides
    if (!overrides || typeof overrides !== 'object' || Object.keys(overrides).length > 300 || Object.values(overrides).some(item => !item || typeof item !== 'object' || Object.keys(item).some(key => !['title', 'hidden'].includes(key)) || 'title' in item && (typeof item.title !== 'string' || [...item.title].length > 255) || 'hidden' in item && typeof item.hidden !== 'boolean')) fail('toc_overrides', 'تنظیمات فهرست سرفصل‌ها معتبر نیست.')
  }
  return errors
}
export function blogPayload(draft, version, resource = 'posts') {
  const payload = JSON.parse(JSON.stringify(Object.fromEntries(Object.keys(blogDraft(resource)).filter(key => key in draft).map(key => [key, draft[key]]))))
  for (const key of ['parent_id', 'primary_category_id', 'series_id']) if (key in payload) payload[key] = payload[key] === '' || payload[key] === null ? null : Number(normalizeDigits(String(payload[key])))
  for (const key of ['series_position', 'sort_order']) if (key in payload) payload[key] = Number(normalizeDigits(String(payload[key])))
  if (version !== undefined) payload.lock_version = version
  return payload
}
