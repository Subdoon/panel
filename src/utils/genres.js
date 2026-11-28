import { slugFromTitle } from './slug.js'
import { validCatalogImagePath } from './catalogImage.js'

export const genrePageSizes = [10, 15, 25, 50].map(value => ({ value, label: `${new Intl.NumberFormat('fa-IR').format(value)} ردیف` }))
export const genreSortFields = [{ value: 'name', label: 'نام ژانر' }, { value: 'slug', label: 'نامک' }, { value: 'post_count', label: 'تعداد پست' }, { value: 'created_at', label: 'تاریخ ایجاد' }, { value: 'updated_at', label: 'آخرین ویرایش' }]
export const genreNumber = value => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)
export const genreEditorTabs = [
  { id: 'identity', label: 'مشخصات', icon: 'category' },
  { id: 'artwork', label: 'تصاویر', icon: 'gallery' },
  { id: 'seo', label: 'سئو', icon: 'search-normal' },
  { id: 'content', label: 'محتوای صفحه', icon: 'note-text' },
]
export function genreErrorTab(field) {
  if (['name', 'slug'].includes(field)) return 'identity'
  if (['thumbnail', 'cover'].includes(field)) return 'artwork'
  if (field === 'seo' || field.startsWith('seo.')) return 'seo'
  return field === 'html_content' ? 'content' : null
}
export function genreDraft(genre = {}) {
  genre ||= {}
  return {
    name: genre.name ?? '', slug: genre.slug ?? '', thumbnail: genre.thumbnail ?? '', cover: genre.cover ?? '',
    seo: { title: genre.seo?.title ?? '', description: genre.seo?.description ?? '', keywords: [...(genre.seo?.keywords ?? [])], canonical_url: genre.seo?.canonical_url ?? '' },
    html_content: genre.html_content ?? '',
  }
}
function invalid(errors) { if (Object.keys(errors).length) { const error = new Error('فیلدهای مشخص‌شده را بررسی کنید.'); error.errors = errors; throw error } }
export function genrePayload(draft, original) {
  const errors = {}, body = {}, baseline = genreDraft(original)
  for (const key of ['name', 'slug', 'thumbnail', 'cover']) {
    let value = draft[key].trim()
    if (key === 'slug' && !value) value = slugFromTitle(draft.name, 255)
    if (['name', 'slug'].includes(key) && !value) errors[key] = 'این فیلد الزامی است.'
    if (value.length > (['thumbnail', 'cover'].includes(key) ? 2048 : 255)) errors[key] = 'طول مقدار واردشده بیش از حد مجاز است.'
    if (['thumbnail', 'cover'].includes(key) && value && !validCatalogImagePath(value)) errors[key] = 'مسیر یا نشانی معتبر تصویر را وارد کنید.'
    if (!original || value !== baseline[key]) body[key] = value || null
  }
  invalid(errors)
  return body
}
