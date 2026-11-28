import { slugFromTitle } from './slug.js'

export const countryPageSizes = [10, 15, 25, 50].map(value => ({ value, label: `${new Intl.NumberFormat('fa-IR').format(value)} ردیف` }))
export const countrySortFields = [{ value: 'name', label: 'نام کشور' }, { value: 'slug', label: 'نامک' }, { value: 'post_count', label: 'تعداد پست' }, { value: 'created_at', label: 'تاریخ ایجاد' }, { value: 'updated_at', label: 'آخرین ویرایش' }]
export const countryNumber = value => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)
export function countryDraft(country = {}) {
  country ||= {}
  return {
    name: country.name ?? '', slug: country.slug ?? '',
    seo: { title: country.seo?.title ?? '', description: country.seo?.description ?? '', keywords: [...(country.seo?.keywords ?? [])], canonical_url: country.seo?.canonical_url ?? '' },
    html_content: country.html_content ?? '',
  }
}
function invalid(errors) { if (Object.keys(errors).length) { const error = new Error('فیلدهای مشخص‌شده را بررسی کنید.'); error.errors = errors; throw error } }
export function countryPayload(draft, original) {
  const errors = {}, body = {}, baseline = countryDraft(original)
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
