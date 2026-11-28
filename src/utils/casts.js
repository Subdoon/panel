import { slugFromTitle } from './slug.js'
import { validCatalogImagePath } from './catalogImage.js'

export const castTypes = [{ value: 'actor', label: 'بازیگر مرد' }, { value: 'actress', label: 'بازیگر زن' }, { value: 'director', label: 'کارگردان' }, { value: 'creator', label: 'خالق اثر' }]
export const castTypeLabel = value => castTypes.find(type => type.value === value)?.label || 'نامشخص'
export const castName = cast => cast.name_fa || cast.name
export const castEditorTabs = [
  { id: 'identity', label: 'مشخصات', icon: 'user' },
  { id: 'artwork', label: 'تصویر', icon: 'gallery' },
  { id: 'seo', label: 'سئو', icon: 'search-normal' },
  { id: 'content', label: 'بیوگرافی', icon: 'note-text' },
  { id: 'metadata', label: 'اطلاعات تکمیلی', icon: 'info-circle' },
]
export function castErrorTab(field) {
  if (field === 'search_aliases' || field.startsWith('search_aliases.') || ['name', 'name_fa', 'slug', 'cast_type'].includes(field)) return 'identity'
  if (field === 'avatar') return 'artwork'
  if (field === 'seo' || field.startsWith('seo.')) return 'seo'
  return field === 'html_content' ? 'content' : null
}
export const castPageSizes = [10, 15, 25, 50].map(value => ({ value, label: `${new Intl.NumberFormat('fa-IR').format(value)} ردیف` }))
export const castSortFields = [{ value: 'name', label: 'نام اصلی' }, { value: 'name_fa', label: 'نام فارسی' }, { value: 'cast_type', label: 'نقش' }, { value: 'slug', label: 'نامک' }, { value: 'post_count', label: 'تعداد پست' }, { value: 'created_at', label: 'تاریخ ایجاد' }, { value: 'updated_at', label: 'آخرین ویرایش' }]
export const castNumber = value => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value)
export function castDraft(cast = {}) {
  cast ||= {}
  return {
    search_aliases: (cast.search_aliases || []).join('\n'),
    name: cast.name ?? '', name_fa: cast.name_fa ?? '', slug: cast.slug ?? '', avatar: cast.avatar ?? '', cast_type: cast.cast_type ?? 'actor',
    seo: { title: cast.seo?.title ?? '', description: cast.seo?.description ?? '', keywords: [...(cast.seo?.keywords ?? [])], canonical_url: cast.seo?.canonical_url ?? '' },
    html_content: cast.html_content ?? '',
  }
}
function invalid(errors) { if (Object.keys(errors).length) { const error = new Error('فیلدهای مشخص‌شده را بررسی کنید.'); error.errors = errors; throw error } }
export function castPayload(draft, original) {
  const errors = {}, body = {}, baseline = original || castDraft()
  for (const key of ['name', 'name_fa', 'slug', 'avatar', 'cast_type']) {
    let value = draft[key].trim()
    if (key === 'slug' && !value) value = slugFromTitle(draft.name, 255)
    if (['name', 'slug'].includes(key) && !value) errors[key] = 'این فیلد الزامی است.'
    if (value.length > (key === 'avatar' ? 2048 : 255)) errors[key] = 'طول مقدار واردشده بیش از حد مجاز است.'
    if (key === 'avatar' && value && !validCatalogImagePath(value)) errors[key] = 'مسیر یا نشانی معتبر تصویر را وارد کنید.'
    if (key === 'cast_type' && !castTypes.some(type => type.value === value)) errors.cast_type = 'نقش هنرمند را انتخاب کنید.'
    if (!original || value !== baseline[key]) body[key] = value || null
  }
  const aliases = draft.search_aliases.split('\n').map(alias => alias.trim()).filter(Boolean)
  if (aliases.length > 30) errors.search_aliases = 'حداکثر ۳۰ نام جایگزین وارد کنید.'
  else if (aliases.some(alias => [...alias].length > 255)) errors.search_aliases = 'هر نام حداکثر ۲۵۵ نویسه دارد.'
  else if (new Set(aliases).size !== aliases.length) errors.search_aliases = 'نام‌های جایگزین باید متفاوت باشند.'
  if (aliases.join('\n') !== (original?.search_aliases || '')) body.search_aliases = aliases
  invalid(errors)
  return body
}
