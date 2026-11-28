import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { effectScope, nextTick } from 'vue'
import { useContactInbox } from '../src/composables/useContactInbox.js'
import { activateAdminSession, adminPermissions, clearAdminSession } from '../src/services/adminSession.js'
import { contactPermissions } from '../src/services/contactMessages.js'

test('switching messages discards late details and losing detail access clears private text', async t => {
  const date = '2026-11-01T12:30:00Z'
  const rows = [1, 2].map(id => ({ id, title: String(id), status: 'new', created_at: date, updated_at: date }))
  const meta = { current_page: 1, last_page: 1, per_page: 15, total: 2, from: 1, to: 2 }
  const details = new Map()
  t.mock.method(globalThis, 'fetch', async path => {
    if (path.startsWith('/api/admin/contact-messages?')) return Response.json({ data: rows, meta })
    const id = Number(path.split('/').at(-1))
    return new Promise(resolve => details.set(id, () => resolve(Response.json({
      data: { ...rows[id - 1], body: `private ${id}`, telegram_id: `sender${id}` },
    }))))
  })
  globalThis.window = { matchMedia: () => ({ matches: false }) }
  activateAdminSession({ token: 'test', expires_at: null, admin: { effective_permissions: ['*'] } })
  const scope = effectScope()
  t.after(() => { scope.stop(); delete globalThis.window; clearAdminSession() })
  const inbox = scope.run(useContactInbox)
  await setImmediate()
  inbox.select(inbox.list.data[0])
  inbox.select(inbox.list.data[1])
  details.get(2)()
  await setImmediate()
  details.get(1)()
  await setImmediate()
  assert.equal(inbox.message.value.body, 'private 2')
  adminPermissions.value = [contactPermissions.list]
  await nextTick()
  assert.equal(inbox.message.value.id, 2)
  assert.equal(inbox.detail.data, null)
  assert.ok(!('body' in inbox.message.value) && !('telegram_id' in inbox.message.value))
})
