import { normalizeDigits, toPersianDigits } from './digits.js'

export const postTypes = Object.freeze([
  { value: 'movie', label: 'فیلم', icon: 'monitor' },
  { value: 'tv_show', label: 'سریال', icon: 'task' },
  { value: 'mini_series', label: 'مینی‌سریال', icon: 'timer' },
])
export const postStatuses = Object.freeze([
  { value: 'published', label: 'منتشرشده' },
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'coming_soon', label: 'به‌زودی' },
])
export const postSortOptions = Object.freeze([
  { value: 'created_at', label: 'تاریخ ایجاد' },
  { value: 'updated_at', label: 'آخرین ویرایش' },
  { value: 'title', label: 'عنوان محتوا' },
  { value: 'post_type', label: 'نوع محتوا' },
  { value: 'release_year', label: 'سال انتشار' },
  { value: 'imdb_rate', label: 'امتیاز IMDb' },
  { value: 'status', label: 'وضعیت انتشار' },
  { value: 'id', label: 'شناسه پست' },
])
export const postSortDirections = Object.freeze([{ value: 'desc', label: 'نزولی' }, { value: 'asc', label: 'صعودی' }])
export const postFilterDefaults = Object.freeze({ q: '', post_types: '', statuses: '', release_year: '', age_rating_id: '', imdb_id: '', title: '', slug: '', sort: 'updated_at', direction: 'desc', per_page: 20, page: 1 })

export class PostFilterError extends Error {
  constructor(errors) { super('گزینه‌های فیلتر را بررسی کنید.'); this.errors = errors }
}

export function normalizePostFilters(values = {}) {
  const result = { ...postFilterDefaults }, errors = {}
  for (const key of ['q', 'title', 'slug', 'imdb_id', 'release_year', 'age_rating_id']) {
    if (values[key] !== undefined && typeof values[key] !== 'string' && typeof values[key] !== 'number') errors[key] = 'یک مقدار معتبر وارد کنید.'
    result[key] = String(values[key] ?? '').trim()
  }
  for (const key of ['q', 'title', 'slug']) if (result[key].length > 255) errors[key] = 'حداکثر ۲۵۵ نویسه وارد کنید.'
  for (const [key, options] of [['post_types', postTypes], ['statuses', postStatuses]]) {
    const raw = values[key] ?? ''
    const selected = (Array.isArray(raw) ? raw : [raw]).flatMap(value => String(value).split(',')).map(value => value.trim()).filter(Boolean)
    if (selected.some(value => !options.some(option => option.value === value))) errors[key] = 'گزینه انتخاب‌شده معتبر نیست.'
    result[key] = options.filter(option => selected.includes(option.value)).map(option => option.value).join(',')
  }
  result.age_rating_id = normalizeDigits(result.age_rating_id)
  if (result.age_rating_id && !/^[1-9]\d*$/.test(result.age_rating_id)) errors.age_rating_id = 'شناسهٔ رده سنی معتبر وارد کنید.'
  result.release_year = normalizeDigits(result.release_year)
  if (result.release_year && (!/^\d{4}$/.test(result.release_year) || Number(result.release_year) < 1800 || Number(result.release_year) > 2100)) errors.release_year = 'سال میلادی باید بین ۱۸۰۰ تا ۲۱۰۰ باشد.'
  result.imdb_id = normalizeDigits(result.imdb_id)
  if (result.imdb_id && (!/^tt\d+$/.test(result.imdb_id) || result.imdb_id.length > 32)) errors.imdb_id = 'شناسه را مانند tt1234567 وارد کنید.'
  for (const [key, fallback, max] of [['per_page', 20, 100], ['page', 1, Number.MAX_SAFE_INTEGER]]) {
    const raw = normalizeDigits(String(values[key] ?? fallback))
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)) || Number(raw) < 1 || Number(raw) > max) errors[key] = key === 'page' ? 'شماره صفحه معتبر نیست.' : 'تعداد در هر صفحه باید بین ۱ تا ۱۰۰ باشد.'
    result[key] = Number(raw)
  }
  for (const [key, options] of [['sort', postSortOptions], ['direction', postSortDirections]]) {
    result[key] = values[key] ?? postFilterDefaults[key]
    if (!options.some(option => option.value === result[key])) errors[key] = 'گزینه مرتب‌سازی معتبر نیست.'
  }
  if (Object.keys(errors).length) throw new PostFilterError(errors)
  return result
}

export function postQuery(values) {
  const filters = normalizePostFilters(values)
  return Object.fromEntries(Object.entries(filters).filter(([key, value]) => value !== '' && value !== postFilterDefaults[key]).map(([key, value]) => [key, String(value)]))
}

export function postFilterChips(filters) {
  const chips = []
  for (const [key, options] of [['post_types', postTypes], ['statuses', postStatuses]]) {
    for (const option of options) if (filters[key].split(',').includes(option.value)) chips.push({ key, value: option.value, label: option.label })
  }
  for (const [key, label] of [['q', 'جست‌وجو'], ['release_year', 'سال'], ['age_rating_id', 'شناسهٔ رده سنی'], ['imdb_id', 'شناسه IMDb'], ['title', 'عنوان'], ['slug', 'نامک']]) {
    if (filters[key]) chips.push({ key, label: `${label}: ${key === 'release_year' ? toPersianDigits(filters[key]) : filters[key]}` })
  }
  return chips
}

export const postTypeLabel = value => postTypes.find(option => option.value === value)?.label || 'نامشخص'
export const postSortLabel = filters => `${postSortOptions.find(option => option.value === filters.sort)?.label || ''} · ${filters.direction === 'asc' ? 'صعودی' : 'نزولی'}`
export const postStatusLabel = value => postStatuses.find(option => option.value === value)?.label || 'نامشخص'
export const postTitle = post => post.title_fa || post.title
export const postNumber = value => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)
export const postYear = value => toPersianDigits(value)
export function normalizeImdbId(input) {
  const value = normalizeDigits(String(input ?? '')).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim()
  let imdbId = value.toLowerCase()
  if (!/^tt\d+$/.test(imdbId)) {
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
      if (!['http:', 'https:'].includes(url.protocol) || !/(^|\.)imdb\.com$/i.test(url.hostname) || url.username || url.password) throw new Error()
      imdbId = url.pathname.match(/^\/title\/(tt\d+)(?:\/|$)/i)?.[1]?.toLowerCase() || ''
    } catch { imdbId = '' }
  }
  if (!/^tt\d+$/.test(imdbId) || imdbId.length > 32) throw new PostFilterError({ imdb_id: 'شناسه مانند tt1234567 یا لینک صفحه عنوان در IMDb را وارد کنید.' })
  return imdbId
}
