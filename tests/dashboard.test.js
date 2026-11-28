import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { setImmediate as settled } from 'node:timers/promises'
import { effectScope, nextTick } from 'vue'
import { useDashboard } from '../src/composables/useDashboard.js'
import { activateAdminSession, clearAdminSession } from '../src/services/adminSession.js'
import { readDashboard } from '../src/services/dashboard.js'

const originalFetch = globalThis.fetch
function login(permissions) {
  activateAdminSession({ token: 'dashboard-test', expires_at: null, admin: { id: 1, effective_permissions: permissions } })
}
afterEach(() => {
  clearAdminSession()
  globalThis.fetch = originalFetch
})

test('a language change resets the ranking page and discards the preceding page response', async t => {
  login(['GET /api/admin/dashboard/top-posts'])
  const scope = effectScope()
  t.after(() => scope.stop())
  const calls = []
  globalThis.fetch = (url, { signal }) => new Promise(resolve => calls.push({ url, signal, resolve }))
  const dashboard = scope.run(useDashboard)
  dashboard.pages.topPosts.value = 2
  await nextTick()
  dashboard.language.value = 'fa'
  await nextTick()
  assert.deepEqual(calls.map(call => call.url), [
    '/api/admin/dashboard/top-posts?period=30d&page=1&per_page=5',
    '/api/admin/dashboard/top-posts?period=30d&page=2&per_page=5',
    '/api/admin/dashboard/top-posts?period=30d&language=fa&page=1&per_page=5',
  ])
  assert.deepEqual(calls.map(call => call.signal.aborted), [true, true, false])
  for (const [index, page] of [[2, 1], [1, 2], [0, 1]]) {
    calls[index].resolve(Response.json({
      data: [{ id: index + 1, title: 'Example', title_fa: null, post_type: 'movie', downloads: 5 }],
      meta: { current_page: page, last_page: 2, per_page: 5, from: (page - 1) * 5 + 1, to: (page - 1) * 5 + 1, total: 6 },
    }))
    await settled()
    assert.equal(dashboard.regions.topPosts.state.data[0].id, 3)
  }
})

test('incomplete reports produce a retryable error instead of empty queues or broken charts', async () => {
  login(['*'])
  globalThis.fetch = async () => Response.json({ data: {} })
  for (const key of ['attention', 'summary', 'trends', 'activity', 'topPosts']) {
    await assert.rejects(readDashboard(key), { code: 'invalid_response' })
  }
})
