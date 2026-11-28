import { parseIntegerJson, stringifyIntegerBody } from '../utils/integerJson.js'

const apiBase = (import.meta.env?.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')

export class AdminApiError extends Error {
  constructor(message, { status = 0, errors = {}, retryAfter = null, code = 'request_failed' } = {}) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
    this.errors = errors
    this.retryAfter = retryAfter
    this.code = code
  }
}

export async function adminRequest(path, { method = 'GET', body, token, signal, integerFields = [], responseType = 'json' } = {}) {
  const headers = { Accept: responseType === 'webp' ? 'image/webp, application/json' : 'application/json' }
  const multipart = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  let response
  try {
    response = await fetch(`${apiBase}/api/admin/${path}`, {
      method, headers, signal, credentials: 'omit', cache: 'no-store',
      body: body === undefined ? undefined : multipart ? body : stringifyIntegerBody(body, integerFields),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new AdminApiError('ارتباط با سرور برقرار نشد. اتصال و نشانی API را بررسی کنید.', { code: 'network_error' })
  }
  if (response.ok && responseType === 'webp') {
    if (response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'image/webp') {
      throw new AdminApiError('پاسخ سرور یک تصویر WebP معتبر نیست.', { code: 'invalid_response' })
    }
    return response.blob()
  }
  let payload
  try { payload = parseIntegerJson(await response.text()) } catch { /* Non-JSON errors use safe localized messages. */ }
  if (!response.ok) {
    // Never render raw proxy HTML or database error messages returned with 5xx.
    const fallback = response.status === 401 ? 'نشست مدیریت پایان یافته است. دوباره وارد شوید.'
      : response.status === 403 ? 'مجوز انجام این عملیات را ندارید.'
        : response.status === 429 ? 'تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد تلاش کنید.'
          : response.status >= 500 ? 'سرور در حال حاضر پاسخ‌گو نیست. کمی بعد تلاش کنید.'
            : 'درخواست انجام نشد. دوباره تلاش کنید.'
    const safeText = value => typeof value === 'string' && value.length <= 2000 && !/[<>]/.test(value)
    const message = response.status < 500 && safeText(payload?.message) ? payload.message : fallback
    const errors = response.status === 422 && payload?.errors && typeof payload.errors === 'object'
      ? Object.fromEntries(Object.entries(payload.errors).filter(([, messages]) => Array.isArray(messages) && messages.every(safeText)))
      : {}
    const retryAfter = Number(response.headers.get('Retry-After'))
    throw new AdminApiError(message, {
      status: response.status, errors,
      code: typeof payload?.code === 'string' && /^[a-z][a-z0-9_]{0,80}$/.test(payload.code) ? payload.code : 'request_failed',
      retryAfter: retryAfter > 0 ? retryAfter : null,
    })
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AdminApiError('پاسخ سرور کامل نیست. دوباره تلاش کنید.', { code: 'invalid_response', status: response.status })
  }
  return payload
}

function requireAdmin(result) {
  if (!result.data?.id || !Array.isArray(result.data.effective_permissions)) {
    throw new AdminApiError('پاسخ پروفایل مدیر کامل نیست.', { code: 'invalid_response' })
  }
  return result
}

export async function startAdminLogin({ email, password }) {
  const result = await adminRequest('auth/login', { method: 'POST', body: { email, password, token_name: 'subdoon-panel' } })
  const data = result.data
  if (data?.token_type !== 'Bearer' || typeof data.token !== 'string' || !data.token
    || !(data.expires_at === null || (typeof data.expires_at === 'string' && Number.isFinite(Date.parse(data.expires_at))))
    || !data.admin?.id || !Array.isArray(data.admin.effective_permissions)) {
    throw new AdminApiError('پاسخ ورود سرور کامل نیست. دوباره تلاش کنید.', { code: 'invalid_response' })
  }
  return data
}

export async function readAdminProfile(token) {
  return requireAdmin(await adminRequest('auth/me', { token }))
}

export function revokeAdminToken(token) {
  return adminRequest('auth/logout', { method: 'POST', token })
}
