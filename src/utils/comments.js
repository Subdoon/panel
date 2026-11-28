import { latinDigits } from './persianDateTime.js'

export const commentStatuses = [
  { value: 'pending', label: 'در انتظار بررسی' }, { value: 'approved', label: 'تأییدشده' }, { value: 'rejected', label: 'ردشده' },
]
export const commentPageSizes = [15, 25, 50, 100].map(value => ({ value, label: value.toLocaleString('fa-IR') }))
export const commentRatings = [{ value: '', label: 'بدون امتیاز' }, ...[1, 2, 3, 4, 5].map(value => ({ value: String(value), label: `${value.toLocaleString('fa-IR')} از ۵` }))]
export const commentNumber = value => Number(value).toLocaleString('fa-IR')
export const commentStatusLabel = value => commentStatuses.find(option => option.value === value)?.label || 'نامشخص'
export function commentAuthor(item) {
  if (item.author?.name) return item.author.name
  if (item.author?.type === 'guest') return 'کاربر مهمان'
  if (item.author?.type === 'user') return `کاربر شماره ${item.author.id}`
  return item.admin_id !== null ? 'مدیر' : 'نویسنده در دسترس نیست'
}
export const commentStatusLocked = item => item?.admin_id !== null && item?.admin_id !== undefined && item?.parent_id !== null
export function commentId(value) {
  if (!['string', 'number'].includes(typeof value) || typeof value === 'number' && !Number.isSafeInteger(value)) return ''
  const text = latinDigits(String(value)).trim()
  return /^[1-9]\d*$/.test(text) ? text : ''
}
export function commentQuery(query = {}) {
  const page = typeof query.page === 'string' && /^\d+$/.test(query.page) ? Number(query.page) : 1
  return { q: typeof query.q === 'string' ? query.q.trim().slice(0, 255) : '',
    status: commentStatuses.some(option => option.value === query.status) ? query.status : '',
    post_id: commentId(query.post_id), user_id: commentId(query.user_id),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    per_page: !Array.isArray(query.per_page) && commentPageSizes.some(option => option.value === Number(query.per_page)) ? Number(query.per_page) : 15 }
}
export function commentRouteQuery(filters) {
  return Object.fromEntries(Object.entries(filters).filter(([key, value]) => value !== '' && !(key === 'page' && value === 1) && !(key === 'per_page' && value === 15)).map(([key, value]) => [key, String(value)]))
}
export function commentDraft(item) {
  return { post_id: String(item?.post_id ?? ''), parent_id: String(item?.parent_id ?? ''), body: item?.body ?? '',
    mobo_rate: String(item?.mobo_rate ?? ''), status: item?.status ?? 'approved', is_spoiler: item?.is_spoiler ?? false }
}
export function commentPayload(draft, original = null, baseline = null) {
  const errors = {}, body = { body: draft.body.trim(), parent_id: commentId(draft.parent_id) || null,
    mobo_rate: draft.mobo_rate === '' ? null : Number(draft.mobo_rate), status: draft.status, is_spoiler: draft.is_spoiler }
  if (!original) { body.post_id = commentId(draft.post_id); if (!body.post_id) errors.post_id = 'اثر را انتخاب کنید یا شناسه معتبر وارد کنید.' }
  if (!body.body) errors.body = 'متن کامنت را وارد کنید.'
  if ([...body.body].length > 5000) errors.body = 'متن کامنت حداکثر ۵۰۰۰ نویسه است.'
  if (draft.parent_id !== '' && !body.parent_id) errors.parent_id = 'شناسه کامنت والد باید عدد صحیح مثبت باشد.'
  if (original && body.parent_id === String(original.id)) errors.parent_id = 'کامنت نمی‌تواند پاسخ به خودش باشد.'
  if (body.mobo_rate !== null && (!Number.isInteger(body.mobo_rate) || body.mobo_rate < 1 || body.mobo_rate > 5)) errors.mobo_rate = 'امتیاز باید بین ۱ تا ۵ باشد.'
  if (!commentStatuses.some(option => option.value === body.status)) errors.status = 'وضعیت معتبر انتخاب کنید.'
  if (body.parent_id && (!original || original.admin_id !== null) && body.status !== 'approved') errors.status = 'پاسخ مدیر باید تأییدشده باشد.'
  if (typeof body.is_spoiler !== 'boolean') errors.is_spoiler = 'وضعیت اسپویلر معتبر نیست.'
  if (Object.keys(errors).length) throw Object.assign(new Error('فیلدهای مشخص‌شده را بررسی کنید.'), { errors })
  if (baseline) for (const key of Object.keys(body)) if (draft[key] === baseline[key]) delete body[key]
  return body
}
