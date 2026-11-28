import { slugFromTitle } from './slug.js'

export const channelNumber = value => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)
export const channelPageSizes = [10, 15, 25, 50].map(value => ({ value, label: `${channelNumber(value)} ردیف` }))
export const channelSortFields = [{ value: 'name', label: 'نام شبکه' }, { value: 'slug', label: 'نامک' }, { value: 'post_count', label: 'تعداد پست' }, { value: 'created_at', label: 'تاریخ ایجاد' }, { value: 'updated_at', label: 'آخرین ویرایش' }]
export function channelDraft(channel = {}) {
  return {
    name: channel.name ?? '', slug: channel.slug ?? '',
    seo: { title: channel.seo?.title ?? '', description: channel.seo?.description ?? '', keywords: [...(channel.seo?.keywords ?? [])], canonical_url: channel.seo?.canonical_url ?? '' },
    html_content: channel.html_content ?? '',
  }
}
function invalid(errors) { if (Object.keys(errors).length) { const error = new Error('فیلدهای مشخص‌شده را بررسی کنید.'); error.errors = errors; throw error } }
export function channelPayload(draft, baseline = null) {
  const errors = {}, body = {}
  for (const key of ['name', 'slug']) {
    const value = draft[key].trim() || (key === 'slug' ? slugFromTitle(draft.name, 255) : '')
    if (!value) errors[key] = 'این فیلد الزامی است.'
    if ([...value].length > 255) errors[key] = 'حداکثر ۲۵۵ نویسه وارد کنید.'
    if (!baseline || value !== baseline[key]) body[key] = value
  }
  invalid(errors)
  return body
}
