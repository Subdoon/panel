import { AdminApiError } from './adminAuth.js'
import { authorizedAdminRequest } from './adminSession.js'
import { validAdminId } from '../utils/admins.js'

export const quotaWindows = [
  { seconds: 60, label: 'دقیقه' }, { seconds: 3600, label: 'ساعت' }, { seconds: 86400, label: 'روز' },
]
const count = value => Number.isSafeInteger(value) && value >= 0
const nullableTime = value => value === null || typeof value === 'string'
const fieldMessages = {
  label: 'نام کلید را با حداکثر ۱۲۰ نویسه وارد کنید.',
  secret: 'کلید باید بین ۸ تا ۵۱۲ نویسهٔ انگلیسیِ قابل چاپ و بدون فاصله باشد.',
  enabled: 'وضعیت فعال بودن کلید را بررسی کنید.',
}
const errorsByStatus = {
  401: 'نشست مدیریت پایان یافته است.', 403: 'مجوز انجام این عملیات را ندارید.',
  404: 'این کلید دیگر در دسترس نیست.', 409: 'این کلید قبلاً ثبت شده است.',
  422: 'اطلاعات ارسالی را بررسی کنید.', 429: 'تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد تلاش کنید.',
}

// Provider credentials and upstream exception text must never reach operational messages.
async function request(path, options) {
  try { return await authorizedAdminRequest(`subsource/${path}`, options) }
  catch (error) {
    if (error.name === 'AbortError' || error.code === 'session_ended') throw error
    const errors = Object.fromEntries(Object.entries(fieldMessages).filter(([key]) => Object.hasOwn(error.errors ?? {}, key)))
    if (error.status === 409) errors.secret = errorsByStatus[409]
    const message = error.status === 429 && error.retryAfter
      ? `تعداد درخواست‌ها بیش از حد مجاز است. پس از ${error.retryAfter.toLocaleString('fa-IR')} ثانیه دوباره تلاش کنید.`
      : errorsByStatus[error.status] ?? 'ارتباط با سرویس ساب‌سورس برقرار نشد. دوباره تلاش کنید.'
    throw new AdminApiError(message, {
      status: error.status, retryAfter: error.retryAfter, errors,
    })
  }
}
function invalidResponse() { throw new AdminApiError('پاسخ ساب‌سورس کامل نیست. دوباره تلاش کنید.', { code: 'invalid_response' }) }

function redactedKey(row) {
  if (!validAdminId(row?.id) || typeof row.label !== 'string' || !/^•{4}[!-~]{4}$/.test(row.masked_key)
    || typeof row.enabled !== 'boolean' || !nullableTime(row.blocked_until)
    || !(row.last_error === null || count(row.last_error))) invalidResponse()
  for (const { seconds } of quotaWindows) {
    if (!['used', 'limit', 'remaining'].every(field => count(row.usage?.[seconds]?.[field]))) invalidResponse()
  }
  const { id, label, masked_key, enabled, blocked_until, last_error, usage } = row
  return { id, label, masked_key, enabled, blocked_until, last_error, usage }
}

export async function listKeys(page, signal) {
  const { data, meta } = await request(`keys?page=${page}&per_page=20`, { signal })
  if (!Array.isArray(data) || !Number.isInteger(meta?.current_page) || meta.current_page < 1
    || !Number.isInteger(meta.last_page) || meta.last_page < 1 || !count(meta.total)) invalidResponse()
  return { data: data.map(redactedKey), meta }
}

export function keyPayload(mode, draft, row) {
  const body = {}, errors = {}
  if (mode !== 'rotate') {
    const label = draft.label.trim()
    if (!label || [...label].length > 120) errors.label = fieldMessages.label
    if (label !== row?.label) body.label = label
    if (draft.enabled !== row?.enabled) body.enabled = draft.enabled
  }
  if (mode !== 'edit') {
    if (!/^[!-~]{8,512}$/.test(draft.secret)) errors.secret = fieldMessages.secret
    body.secret = draft.secret
  }
  if (Object.keys(errors).length) throw new AdminApiError(errorsByStatus[422], { status: 422, errors })
  return body
}

export async function saveKey(id, body, signal) {
  const path = id == null ? 'keys' : `keys/${id}`
  const { data } = await request(path, { method: id == null ? 'POST' : 'PATCH', body, signal })
  return redactedKey(data)
}
export function removeKey(id, signal) { return request(`keys/${id}`, { method: 'DELETE', signal }) }

export async function fetchSync(signal) {
  const { data } = await request('sync', { signal })
  if (!data || !['pending', 'failed', 'blocked_keys', 'awaiting_evidence'].every(field => count(data[field]))
    || !['recent_success', 'coverage_gap', 'last_reconciliation', 'oldest_due'].every(field => nullableTime(data[field]))) invalidResponse()
  return { data }
}
