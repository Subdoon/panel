import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { activateAdminSession, clearAdminSession } from '../src/services/adminSession.js'
import { listPermissions, updatePermissionDescription } from '../src/services/permissions.js'
import { permissionDescriptionPayload, visiblePermissions } from '../src/utils/permissionDirectory.js'

const originalFetch = globalThis.fetch
afterEach(() => { clearAdminSession(); globalThis.fetch = originalFetch })

test('directory paginates the server search and keeps wildcard and exact IDs intact', async () => {
  activateAdminSession({ token: 'test', expires_at: null, admin: { effective_permissions: ['*'] } })
  const permission = { id: '9007199254740993', name: '*', method: null, endpoint: null, description: null }
  globalThis.fetch = async url => {
    const target = new URL(url, 'http://localhost')
    assert.equal(target.pathname, '/api/admin/permissions')
    assert.deepEqual(Object.fromEntries(target.searchParams), { q: 'مجوز', page: '2', per_page: '1' })
    return Response.json({ data: [permission], meta: { current_page: 2, last_page: 2, from: 2, to: 2, total: 2, per_page: 1 } })
  }
  const { data } = await listPermissions({ q: ' مجوز ', page: '۲', per_page: 1 })
  assert.deepEqual(data, [permission])
  assert.deepEqual(visiblePermissions(data, 'GET', { sort_by: 'method', sort_direction: 'asc' }), [])
})

test('clearing a description sends an explicit null to the description endpoint only', async () => {
  activateAdminSession({ token: 'test', expires_at: null, admin: { effective_permissions: ['*'] } })
  const id = '9007199254740993'
  globalThis.fetch = async (url, options) => {
    assert.equal(url, `/api/admin/permissions/${id}/description`)
    assert.equal(options.method, 'PATCH')
    assert.deepEqual(JSON.parse(options.body), { description: null })
    return Response.json({ message: 'ذخیره شد.', data: { id, name: '*', endpoint: null, method: null, description: null } })
  }
  assert.equal((await updatePermissionDescription(id, permissionDescriptionPayload('   '))).data.description, null)
  assert.throws(() => permissionDescriptionPayload('الف'.repeat(86)), error => Boolean(error.errors.description))
})
