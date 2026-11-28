import { slugFromTitle } from './slug.js'

export const languageNumber = value => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(typeof value === 'string' && /^\d+$/.test(value) ? BigInt(value) : value)
export const languagePageSizes = [10, 15, 25, 50, 100].map(value => ({ value, label: `${languageNumber(value)} ردیف` }))
export const languageSortFields = [
  { value: 'name', label: 'نام زبان' }, { value: 'slug', label: 'نامک' }, { value: 'post_count', label: 'تعداد پست' },
  { value: 'created_at', label: 'تاریخ ایجاد' }, { value: 'updated_at', label: 'آخرین ویرایش' },
]
export const languageDraft = (item = {}) => ({ name: item?.name ?? '', slug: item?.slug ?? '' })
export function languagePayload(draft, baseline = null) {
  const values = { name: draft.name.trim(), slug: draft.slug.trim() || slugFromTitle(draft.name, 255) }, errors = {}
  for (const key of ['name', 'slug']) {
    if (!values[key]) errors[key] = key === 'name' ? 'نام زبان را وارد کنید.' : 'نامک زبان را وارد کنید.'
    else if ([...values[key]].length > 255) errors[key] = 'حداکثر ۲۵۵ نویسه وارد کنید.'
  }
  if (Object.keys(errors).length) { const error = new Error('فیلدهای مشخص‌شده را بررسی کنید.'); error.errors = errors; throw error }
  return Object.fromEntries(Object.entries(values).filter(([key, value]) => !baseline || value !== baseline[key]))
}
export function languageQuery(query = {}) {
  return {
    q: typeof query.q === 'string' ? query.q.trim().slice(0, 255) : '',
    page: typeof query.page === 'string' && /^[1-9]\d*$/.test(query.page) && Number.isSafeInteger(Number(query.page)) ? Number(query.page) : 1,
    per_page: languagePageSizes.some(item => String(item.value) === query.per_page) ? Number(query.per_page) : 15,
    sort_by: languageSortFields.some(item => item.value === query.sort_by) ? query.sort_by : 'name',
    sort_direction: query.sort_direction === 'desc' ? 'desc' : 'asc',
  }
}
export function languageRouteQuery(filters, sort = filters) {
  return Object.fromEntries(Object.entries({ q: filters.q || undefined, page: filters.page > 1 ? String(filters.page) : undefined,
    per_page: filters.per_page !== 15 ? String(filters.per_page) : undefined,
    sort_by: sort.sort_by !== 'name' ? sort.sort_by : undefined, sort_direction: sort.sort_direction !== 'asc' ? sort.sort_direction : undefined,
  }).filter(([, value]) => value !== undefined))
}
export function languageMetadata(item) {
  return Object.entries(item?.meta || {}).map(([key, value]) => ({ key,
    value: value === null || value === '' ? 'ثبت نشده' : typeof value === 'object' ? JSON.stringify(value) : String(value),
  }))
}
