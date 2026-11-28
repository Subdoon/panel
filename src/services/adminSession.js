import { shallowRef } from 'vue'
import { AdminApiError, adminRequest, readAdminProfile, revokeAdminToken } from './adminAuth.js'
import { permissionKeys } from '../utils/permissions.js'

const SESSION_KEY = 'subdoon.admin.session'
const PROFILE_MAX_AGE_MS = 30_000
const adminProfile = shallowRef(null)
const adminPermissions = shallowRef([])
let session = null
let profileRequest = null
let validatedSession = null
let profileValidatedAt = 0
let expiryTimer = null
let sessionRevision = 0

function storage(name = 'localStorage') {
  try {
    return globalThis[name] || null
  } catch {
    return null
  }
}

function saveSession() {
  const persistent = storage()
  const legacy = storage('sessionStorage')
  if (session) {
    try {
      if (persistent) {
        persistent.setItem(SESSION_KEY, JSON.stringify(session))
        try { legacy?.removeItem(SESSION_KEY) } catch { /* Legacy storage may be blocked. */ }
        return
      }
    } catch {
      // Fall back to the current tab when persistent storage is blocked.
    }
  }
  for (const target of session ? [legacy] : [persistent, legacy]) {
    try {
      if (session) target?.setItem(SESSION_KEY, JSON.stringify(session))
      else target?.removeItem(SESSION_KEY)
    } catch {
      // The in-memory session remains usable when browser storage is blocked.
    }
  }
}

function notifySessionEnded() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('subdoon-admin-session-ended'))
}

function clearExpiryTimer() {
  if (expiryTimer) clearTimeout(expiryTimer)
  expiryTimer = null
}

function scheduleExpiry() {
  clearExpiryTimer()
  if (!session || session.expiresAt === null) return
  const remaining = Date.parse(session.expiresAt) - Date.now()
  if (remaining <= 0) {
    clearAdminSession()
    return
  }
  // Browser timers overflow above ~24 days; recheck the authoritative expiry.
  expiryTimer = setTimeout(scheduleExpiry, Math.min(remaining, 2_147_483_647))
  expiryTimer.unref?.()
}

function parseSession(value) {
  try {
    const parsed = JSON.parse(value || 'null')
    if (typeof parsed?.token === 'string' && parsed.token
      && (parsed.expiresAt === null || (Number.isFinite(Date.parse(parsed.expiresAt)) && Date.parse(parsed.expiresAt) > Date.now()))) {
      return { token: parsed.token, expiresAt: parsed.expiresAt }
    }
  } catch {
    // Invalid or expired stored sessions must never grant access.
  }
  return null
}

function loadSession() {
  let stored = null
  try { stored = storage()?.getItem(SESSION_KEY) } catch { /* Try the legacy tab session. */ }
  if (stored === null || stored === undefined) {
    try { stored = storage('sessionStorage')?.getItem(SESSION_KEY) } catch { /* Storage may be blocked. */ }
  }
  session = parseSession(stored)
  saveSession()
  scheduleExpiry()
}

loadSession()

if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.storageArea !== storage() || (event.key !== SESSION_KEY && event.key !== null)) return
  let next
  try { next = parseSession(storage()?.getItem(SESSION_KEY)) } catch { return }
  if (session && next?.token === session.token) {
    if (Date.parse(next.expiresAt) > Date.parse(session.expiresAt)) {
      session.expiresAt = next.expiresAt
      scheduleExpiry()
    }
    return
  }
  const hadSession = Boolean(session)
  resetSessionState()
  session = next
  scheduleExpiry()
  if (hadSession) notifySessionEnded()
})

export { adminProfile, adminPermissions }

export function currentAdminToken() {
  if (session && session.expiresAt !== null && Date.parse(session.expiresAt) <= Date.now()) clearAdminSession()
  return session?.token || null
}

export function hasAdminSession() {
  return Boolean(currentAdminToken())
}

function resetSessionState() {
  sessionRevision++
  session = null
  profileRequest = null
  validatedSession = null
  profileValidatedAt = 0
  adminProfile.value = null
  adminPermissions.value = []
  clearExpiryTimer()
}

export function clearAdminSession() {
  const hadSession = Boolean(session)
  resetSessionState()
  saveSession()
  if (hadSession) notifySessionEnded()
}

export function activateAdminSession({ token, expires_at: expiresAt, admin }) {
  if (typeof token !== 'string' || !token || !(expiresAt === null || (Number.isFinite(Date.parse(expiresAt)) && Date.parse(expiresAt) > Date.now()))) {
    throw new AdminApiError('نشست صادرشده معتبر نیست. ورود را دوباره شروع کنید.', { code: 'invalid_session' })
  }
  session = { token, expiresAt }
  sessionRevision++
  profileRequest = null
  validatedSession = null
  profileValidatedAt = 0
  adminProfile.value = admin
  adminPermissions.value = permissionKeys(admin?.effective_permissions)
  saveSession()
  scheduleExpiry()
}

export function hasFreshAdminProfile() {
  if (!currentAdminToken() || profileRequest?.session === session) return false
  const age = Date.now() - profileValidatedAt
  return validatedSession === session && age >= 0 && age < PROFILE_MAX_AGE_MS
}

export async function ensureAdminProfile() {
  const token = currentAdminToken()
  if (!token) throw new AdminApiError('برای دسترسی به پنل وارد شوید.', { status: 401, code: 'unauthenticated' })
  // A forced check (e.g. returning to the tab) takes precedence over cached permissions.
  if (profileRequest?.session === session) return profileRequest.promise
  if (hasFreshAdminProfile()) {
    return { data: adminProfile.value, permissions: adminPermissions.value }
  }
  return refreshAdminProfile()
}

function acceptProfile(admin) {
  adminProfile.value = admin
  adminPermissions.value = permissionKeys(admin.effective_permissions)
  validatedSession = session
  profileValidatedAt = Date.now()
}

export async function saveOwnAdminName(name) {
  const { data } = await authorizedAdminRequest('auth/me', { method: 'PATCH', body: { name } })
  if (data?.id == null || String(data.id) !== String(adminProfile.value?.id) || typeof data.name !== 'string' || !Array.isArray(data.effective_permissions)) {
    throw new AdminApiError('پاسخ ویرایش پروفایل کامل نیست.', { code: 'invalid_response' })
  }
  // A focus refresh started before this acknowledgement can contain the old name.
  profileRequest = null
  acceptProfile(data)
}

export async function changeOwnAdminPassword({ current_password, password, password_confirmation }) {
  await authorizedAdminRequest('auth/password', { method: 'PATCH', body: { current_password, password, password_confirmation } })
  clearAdminSession()
}

export async function refreshAdminProfile() {
  const token = currentAdminToken()
  if (!token) throw new AdminApiError('برای دسترسی به پنل وارد شوید.', { status: 401, code: 'unauthenticated' })
  if (profileRequest?.session === session) return profileRequest.promise
  const request = { session, promise: null }
  validatedSession = null
  profileValidatedAt = 0
  request.promise = readAdminProfile(token)
    .then(result => {
      if (currentAdminToken() !== token || session !== request.session) throw new AdminApiError('نشست مدیریت پایان یافته است.', { status: 401, code: 'session_ended' })
      if (profileRequest !== request) return { data: adminProfile.value, permissions: adminPermissions.value }
      acceptProfile(result.data)
      return result
    })
    .catch(error => {
      if (session === request.session && profileRequest !== request) return { data: adminProfile.value, permissions: adminPermissions.value }
      if (error instanceof AdminApiError && error.status === 401 && session === request.session) clearAdminSession()
      throw error
    })
    .finally(() => { if (profileRequest === request) profileRequest = null })
  profileRequest = request
  return request.promise
}

export async function logoutAdmin() {
  const token = currentAdminToken()
  const revision = sessionRevision
  if (!token) {
    clearAdminSession()
    return
  }
  try {
    await revokeAdminToken(token)
    if (sessionRevision === revision && currentAdminToken() === token) clearAdminSession()
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 401) {
      if (sessionRevision === revision && currentAdminToken() === token) clearAdminSession()
      return
    }
    throw error
  }
}

export async function authorizedAdminRequest(path, options = {}) {
  const token = currentAdminToken()
  const revision = sessionRevision
  if (!token) throw new AdminApiError('برای دسترسی به پنل وارد شوید.', { status: 401 })
  try {
    const result = await adminRequest(path, { ...options, token })
    if (sessionRevision !== revision || currentAdminToken() !== token) throw new AdminApiError('نشست تغییر کرده است.', { code: 'session_ended' })
    return result
  } catch (error) {
    if (error.status === 401 && sessionRevision === revision && currentAdminToken() === token) clearAdminSession()
    throw error
  }
}
