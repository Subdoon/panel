import { slugFromTitle } from './slug.js'

export const ageRatingPageSizes = [10, 15, 25, 50].map(value => ({ value, label: `${new Intl.NumberFormat('fa-IR').format(value)} ردیف` }))
export const ageRatingSortFields = [{ value: 'name', label: 'نام رده سنی' }, { value: 'slug', label: 'نامک' }, { value: 'post_count', label: 'تعداد پست' }, { value: 'created_at', label: 'تاریخ ایجاد' }, { value: 'updated_at', label: 'آخرین ویرایش' }]
export const ageRatingNumber = value => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)
export const ageRatingEditorTabs = [
  { id: 'identity', label: 'مشخصات', icon: 'shield-tick' },
  { id: 'seo', label: 'سئو', icon: 'search-normal' },
  { id: 'content', label: 'محتوای صفحه', icon: 'note-text' },
]
export function ageRatingErrorTab(field) {
  if (['name', 'slug'].includes(field)) return 'identity'
  if (field === 'seo' || field.startsWith('seo.')) return 'seo'
  return field === 'html_content' ? 'content' : null
}
export function ageRatingDraft(ageRating = {}) {
  ageRating ||= {}
  return {
    name: ageRating.name ?? '', slug: ageRating.slug ?? '',
    seo: { title: ageRating.seo?.title ?? '', description: ageRating.seo?.description ?? '', keywords: [...(ageRating.seo?.keywords ?? [])], canonical_url: ageRating.seo?.canonical_url ?? '' },
    html_content: ageRating.html_content ?? '',
  }
}
function invalid(errors) { if (Object.keys(errors).length) { const error = new Error('فیلدهای مشخص‌شده را بررسی کنید.'); error.errors = errors; throw error } }
export function ageRatingPayload(draft, original) {
  const errors = {}, body = {}, baseline = ageRatingDraft(original)
  for (const key of ['name', 'slug']) {
    let value = draft[key].trim()
    if (key === 'slug' && !value) value = slugFromTitle(draft.name, 255)
    if (['name', 'slug'].includes(key) && !value) errors[key] = 'این فیلد الزامی است.'
    if (value.length > 255) errors[key] = 'طول مقدار واردشده بیش از حد مجاز است.'
    if (!original || value !== baseline[key]) body[key] = value || null
  }
  invalid(errors)
  return body
}
