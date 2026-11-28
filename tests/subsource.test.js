import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { activateAdminSession, clearAdminSession } from '../src/services/adminSession.js'
import { keyPayload, listKeys, saveKey } from '../src/services/subSource.js'
import { formatSubSourceTime } from '../src/utils/subSourceTime.js'

const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch; clearAdminSession() })
function login() {
  activateAdminSession({ token: 'fixture', expires_at: null, admin: { id: 1, effective_permissions: ['*'] } })
}

test('editing metadata and rotating a credential send disjoint PATCH fields', () => {
  const row = { id: 1, label: 'main', enabled: true, masked_key: '••••1234' }
  const draft = { label: 'main', enabled: false, secret: '' }
  assert.deepEqual(keyPayload('edit', draft, row), { enabled: false })
  assert.throws(() => keyPayload('rotate', draft, row), { status: 422 })
  draft.secret = 'fixture-1234'
  assert.deepEqual(keyPayload('rotate', draft, row), { secret: draft.secret })
  assert.deepEqual(keyPayload('create', draft), draft)
  assert.throws(() => keyPayload('create', { ...draft, secret: 'contains space' }), { status: 422 })
})

test('an echoed secret is excluded from validation and conflict errors', async () => {
  login()
  const secret = 'echoed-fixture'
  for (const status of [409, 422]) {
    globalThis.fetch = async () => Response.json({ message: secret, errors: { secret: [secret] } }, { status })
    await assert.rejects(saveKey(2, { secret }), error => error.status === status && Boolean(error.errors.secret)
      && !error.message.includes(secret) && !JSON.stringify(error.errors).includes(secret))
  }
})

test('key listing rejects unmasked credentials and missing quota windows', async () => {
  login()
  const usage = Object.fromEntries([60, 3600, 86400].map(period => [period, { used: 2, limit: 42, remaining: 40 }]))
  const row = { id: 1, label: 'key', masked_key: '••••1234', enabled: true, blocked_until: null, last_error: null, usage }
  globalThis.fetch = async () => Response.json({ data: [{ ...row, secret: 'fixture-secret' }], meta: { current_page: 1, last_page: 1, total: 1 } })
  assert.deepEqual((await listKeys(1)).data, [row])
  row.masked_key = 'fixture-secret'
  await assert.rejects(listKeys(1), { code: 'invalid_response' })
  row.masked_key = '••••1234'
  delete row.usage[3600]
  await assert.rejects(listKeys(1), { code: 'invalid_response' })
})

test('subsource SQL deadlines and ISO discovery times denote the same UTC instant', () => {
  assert.equal(formatSubSourceTime('2026-10-15 23:45:00'), formatSubSourceTime('2026-10-16T03:15:00+03:30'))
  assert.equal(formatSubSourceTime(null), 'ثبت نشده')
})
