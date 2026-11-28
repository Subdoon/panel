import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { activateAdminSession, clearAdminSession } from '../src/services/adminSession.js'
import { deleteRole, listAdmins, listRoles, loadAssignments, mutateAdmin, saveRole } from '../src/services/admins.js'
import { canManageTarget } from '../src/composables/useAdmins.js'

const originalFetch = globalThis.fetch
const permission = { id: 7, name: 'GET /api/admin/posts', method: 'GET', endpoint: '/api/admin/posts', description: null }
const admin = {
  id: 12, name: 'مدیر', email: 'staff@example.test', is_active: true,
  permissions: [], effective_permissions: [permission], roles: [], created_at: null, updated_at: null,
}
function login() {
  activateAdminSession({ token: 'fixture', expires_at: null, admin })
}
function page(data, current = 1, total = data.length) {
  return { data, meta: { current_page: current, per_page: 1, last_page: total, total, from: current, to: current } }
}
afterEach(() => {
  clearAdminSession()
  globalThis.fetch = originalFetch
})

test('role management requires a complete grant set and preserves exact replacement IDs', async () => {
  login()
  const role = { id: 9, name: 'ویراستار', permissions: [permission] }
  const requests = []
  globalThis.fetch = async (url, options) => {
    requests.push([url, options.method, options.body])
    return Response.json({ data: role, message: 'ok' })
  }
  await saveRole(null, { name: role.name, permission_ids: ['9007199254740993'] })
  await saveRole(9, { name: role.name, permission_ids: [] })
  await deleteRole(9)
  assert.deepEqual(requests, [
    ['/api/admin/roles', 'POST', '{"name":"ویراستار","permission_ids":[9007199254740993]}'],
    ['/api/admin/roles/9', 'PUT', '{"name":"ویراستار","permission_ids":[]}'],
    ['/api/admin/roles/9', 'DELETE', undefined],
  ])
  globalThis.fetch = async () => Response.json(page([role]))
  assert.deepEqual((await listRoles({ page: 1, per_page: 1 })).data, [role])
  globalThis.fetch = async () => Response.json(page([{ id: role.id, name: role.name }]))
  await assert.rejects(listRoles({ page: 1, per_page: 1 }), { code: 'invalid_response' })
})

test('lists SubDoon accounts with inherited grants and matches delegation by permission ID', async () => {
  login()
  globalThis.fetch = async () => Response.json(page([admin]))
  assert.deepEqual((await listAdmins()).data, [admin])
  assert.equal(canManageTarget(admin), true)
  assert.equal(canManageTarget({ effective_permissions: [{ ...permission, id: 8 }] }), false)
})

test('role and direct permission replacements use separate routes and preserve numeric IDs', async () => {
  login()
  const requests = []
  globalThis.fetch = async (url, options) => {
    requests.push([url, options.method, options.body])
    return Response.json({ message: 'ok', data: admin })
  }
  await mutateAdmin(12, 'roles', { role_ids: ['9007199254740993'] })
  await mutateAdmin(12, 'sync', { permission_ids: [] })
  assert.deepEqual(requests, [
    ['/api/admin/admins/12/roles', 'PUT', '{"role_ids":[9007199254740993]}'],
    ['/api/admin/admins/12/permissions', 'PUT', '{"permission_ids":[]}'],
  ])
})

test('loads every role catalog page and rejects inconsistent assignments before editing', async () => {
  login()
  const role = { id: 9, name: 'ویرایشگر', permissions: [permission] }
  const secondRole = { ...role, id: 11 }
  globalThis.fetch = async url => {
    const current = Number(new URL(url, 'http://localhost').searchParams.get('page'))
    return Response.json(page([current === 1 ? role : secondRole], current, 2))
  }
  assert.deepEqual((await loadAssignments('roles')).data, [role, secondRole])
  globalThis.fetch = async url => {
    const current = Number(new URL(url, 'http://localhost').searchParams.get('page'))
    return Response.json(page([role], current, 2))
  }
  await assert.rejects(loadAssignments('roles'), { code: 'invalid_response' })
})
