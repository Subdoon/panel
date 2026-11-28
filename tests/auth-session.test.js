import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { AdminApiError, readAdminProfile, startAdminLogin } from '../src/services/adminAuth.js'
import { permissionKeys } from '../src/utils/permissions.js'
import { hasRouteAccess, safeAdminRedirect } from '../src/utils/adminRouteAccess.js'

const memory = () => {
  const data = new Map()
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) }
}
globalThis.localStorage = memory()
globalThis.sessionStorage = memory()
globalThis.window = new EventTarget()
const session = await import('../src/services/adminSession.js')
const originalFetch = globalThis.fetch
const admin = { id: 7, name: 'مدیر', email: 'admin@example.test', is_active: true, permissions: [], effective_permissions: [{ name: 'GET /api/admin/auth/me', method: 'GET', endpoint: '/api/admin/auth/me' }] }
const login = (token = 'test-token', expires_at = null) => ({ token, token_type: 'Bearer', expires_at, admin })
const respond = (payload, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } })
afterEach(() => { session.clearAdminSession(); globalThis.fetch = originalFetch })

test('login uses email/password and unwraps the documented data envelope with nullable expiry', async () => {
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/admin/auth/login')
    assert.equal(options.method, 'POST')
    assert.equal(options.credentials, 'omit')
    assert.deepEqual(JSON.parse(options.body), { email: 'admin@example.test', password: 'test-password', token_name: 'subdoon-panel' })
    assert.equal(options.headers.Authorization, undefined)
    return respond({ message: 'ok', data: login() })
  }
  assert.equal((await startAdminLogin({ email: 'admin@example.test', password: 'test-password' })).expires_at, null)
})

test('Malformed token envelopes never create a session', async () => {
  globalThis.fetch = async () => respond({ challenge_id: 1, expires_at: '2099-01-01T00:00:00Z' })
  await assert.rejects(startAdminLogin({ email: 'a@b.test', password: 'p' }), error => error.code === 'invalid_response')
  assert.equal(session.hasAdminSession(), false)
})

test('profile reads auth/me and permissions nested under data', async () => {
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/admin/auth/me')
    assert.equal(options.headers.Authorization, 'Bearer test-token')
    return respond({ data: admin })
  }
  assert.deepEqual((await readAdminProfile('test-token')).data.effective_permissions, admin.effective_permissions)
})

test('permissions accept wildcard, exact names and method/endpoint aliases, never route names', () => {
  const keys = permissionKeys([{ name: 'custom', method: 'get', endpoint: '/api/admin/posts' }])
  assert.equal(hasRouteAccess({ requiredPermission: 'GET /api/admin/posts' }, keys), true)
  assert.equal(hasRouteAccess({ requiredPermission: 'admin.posts.index' }, keys), false)
  assert.equal(hasRouteAccess({ requiredPermission: 'anything' }, permissionKeys([{ name: '*' }])), true)
})

test('nullable expiry persists only token/expiry, with no profile or permissions', async () => {
  session.activateAdminSession(login())
  assert.equal(session.currentAdminToken(), 'test-token')
  assert.deepEqual(JSON.parse(localStorage.getItem('subdoon.admin.session')), { token: 'test-token', expiresAt: null })
  globalThis.fetch = async () => respond({ data: admin })
  await session.ensureAdminProfile()
  assert.equal(session.adminProfile.value.email, admin.email)
  assert.deepEqual(session.adminPermissions.value, ['GET /api/admin/auth/me'])
})

test('long-lived and expired sessions respect documented expiry without timer overflow', () => {
  session.activateAdminSession(login('long-lived', '2099-01-01T00:00:00Z'))
  assert.equal(session.currentAdminToken(), 'long-lived')
  assert.throws(() => session.activateAdminSession(login('expired', '2000-01-01T00:00:00Z')), AdminApiError)
})

test('403 preserves a valid token and 401 clears it', async () => {
  session.activateAdminSession(login())
  globalThis.fetch = async () => respond({ message: 'forbidden' }, 403)
  await assert.rejects(session.authorizedAdminRequest('posts'), { status: 403 })
  assert.equal(session.hasAdminSession(), true)
  globalThis.fetch = async () => respond({ message: 'unauthenticated' }, 401)
  await assert.rejects(session.authorizedAdminRequest('posts'), { status: 401 })
  assert.equal(session.hasAdminSession(), false)
})

test('profile validation coalesces requests and rejects stale responses after an account change', async () => {
  session.activateAdminSession(login('old'))
  let finish
  let calls = 0
  globalThis.fetch = () => { calls++; return new Promise(resolve => { finish = resolve }) }
  const first = session.ensureAdminProfile()
  const second = session.ensureAdminProfile()
  session.activateAdminSession({ ...login('new'), admin: { ...admin, id: 8 } })
  finish(respond({ data: admin }))
  await Promise.all([assert.rejects(first), assert.rejects(second)])
  assert.equal(calls, 1)
  assert.equal(session.currentAdminToken(), 'new')
  assert.equal(session.adminProfile.value.id, 8)
})

test('late logout acknowledgement cannot clear a replacement account', async () => {
  session.activateAdminSession(login('old'))
  let finish
  globalThis.fetch = () => new Promise(resolve => { finish = resolve })
  const pending = session.logoutAdmin()
  session.activateAdminSession(login('new'))
  finish(respond({ message: 'ok' }))
  await pending
  assert.equal(session.currentAdminToken(), 'new')
})

test('unsafe login return paths are rejected', () => {
  for (const path of ['//evil.test', '/\\evil.test', '/admin/login', '/\nmalformed', 'https://evil.test']) assert.equal(safeAdminRedirect(path), '/')
  assert.equal(safeAdminRedirect('/admin/profile?tab=details'), '/admin/profile?tab=details')
})

test('server errors do not expose upstream internals', async () => {
  globalThis.fetch = async () => respond({ message: 'SQLSTATE private server detail' }, 500)
  await assert.rejects(readAdminProfile('token'), error => error.status === 500 && !error.message.includes('SQLSTATE'))
})
