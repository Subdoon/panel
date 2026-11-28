import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { effectScope } from 'vue'
import { useBlogEditor } from '../src/composables/useBlog.js'
import { useBlogCommentDialog } from '../src/composables/useBlogCommentDialog.js'
import { activateAdminSession, clearAdminSession } from '../src/services/adminSession.js'
import { blogPermissions, listBlog, readBlogAsset } from '../src/services/blog.js'
import { blogCommentQuery } from '../src/utils/blogComments.js'
import { tehranDateToApi, tehranDateToPicker } from '../src/utils/tehranDateTime.js'

const originalFetch = globalThis.fetch
const json = (value, status = 200) => Response.json(value, { status })
function authorize(...permissions) {
  activateAdminSession({ token: 'test-session', expires_at: null, admin: { id: 1, effective_permissions: permissions } })
}
afterEach(() => { globalThis.fetch = originalFetch; clearAdminSession() })

test('blog lists preserve pagination, normalize Persian comment filters and send only their own fields', async () => {
  authorize(blogPermissions['comments.index'])
  const filters = blogCommentQuery({ post_id: '۱۳', unanswered: '1', status: 'pending', page: '۲' })
  const meta = { current_page: 2, last_page: 2, per_page: 20, total: 21, from: 21, to: 21 }
  const comment = { id: 8, post_id: 13, parent_id: null, body: 'نظر', name: 'خواننده', email: null, is_staff: false, depth: 1, status: 'pending', lock_version: 3, rejection_reason: null, created_at: null }
  globalThis.fetch = async (url, request) => {
    const path = new URL(url, 'https://example.invalid')
    assert.equal(path.pathname, '/api/admin/blog/comments')
    assert.deepEqual(Object.fromEntries(path.searchParams), { page: '2', per_page: '20', post_id: '13', unanswered: '1', status: 'pending' })
    assert.equal(request.headers.Authorization, 'Bearer test-session')
    return json({ data: [comment], meta })
  }
  const result = await listBlog('comments', { filters: { ...filters, q: 'unused' }, page: filters.page })
  assert.deepEqual(result, { data: [comment], meta })
})

test('conflicting catalog edits keep the local draft until the manager selects the latest version', async () => {
  authorize(blogPermissions['series.update'], blogPermissions['series.show'])
  const initial = { id: 7, lock_version: 2, title: 'اول', slug: 'اول', description: null, is_active: true }
  const latest = { ...initial, lock_version: 3, title: 'ویرایش دیگر' }
  const writes = []
  globalThis.fetch = async (_url, { method, body }) => {
    if (method === 'GET') return json({ data: latest })
    writes.push(JSON.parse(body))
    return writes.length === 1 ? json({ message: 'نسخه تغییر کرده', code: 'version_conflict' }, 409)
      : json({ data: { ...initial, ...writes[1], lock_version: 4 } })
  }
  const component = effectScope()
  try {
    const editor = component.run(() => useBlogEditor('series', initial.id, initial))
    editor.draft.title = 'پیش‌نویس من'
    await editor.save()
    assert.equal(editor.conflict.value, true)
    await editor.save()
    assert.equal(writes.length, 1)
    await editor.inspectConflict()
    editor.resolveConflict(true)
    await editor.save()
    assert.deepEqual(writes.map(write => [write.title, write.lock_version]), [['پیش‌نویس من', 2], ['پیش‌نویس من', 3]])
  } finally { component.stop() }
})

test('official replies reuse the same UUID on retry, retain the text and respect depth and operation access', async () => {
  authorize(blogPermissions['comments.reply'])
  const guest = { id: 9, post_id: 1, parent_id: null, body: 'پرسش', name: 'مهمان', email: 'reader@example.invalid', is_staff: false, depth: 1, status: 'pending', lock_version: 1, rejection_reason: null, created_at: null }
  const writes = []
  globalThis.fetch = async (url, request) => {
    assert.equal(url, '/api/admin/blog/comments/9/replies')
    const payload = JSON.parse(request.body)
    writes.push(payload)
    return writes.length === 1 ? json({}, 503) : json({ data: { ...guest, id: 10, parent_id: 9, depth: 2, email: null, is_staff: true, status: 'approved', body: payload.body } }, 201)
  }
  const component = effectScope()
  try {
    const dialog = component.run(() => useBlogCommentDialog(guest, 'reply'))
    dialog.body.value = 'پاسخ مدیر'
    assert.equal(await dialog.submit(), false)
    assert.equal(dialog.body.value, 'پاسخ مدیر')
    assert.equal(await dialog.submit(), true)
    assert.deepEqual(writes[0], writes[1])
    assert.match(writes[0].idempotency_key, /^[0-9a-f-]{36}$/i)
    dialog.selectMode('moderate')
    assert.equal(await dialog.submit(), false)
    dialog.selectMode('reply')
    dialog.subject.value.depth = 3
    dialog.body.value = 'پاسخ دیگر'
    assert.equal(await dialog.submit(), false)
    assert.equal(writes.length, 2)
  } finally { component.stop() }
})

test('private blog images use authenticated WebP responses and scheduling round-trips Tehran time', async () => {
  authorize(blogPermissions['assets.thumbnail'])
  const asset = '958d5896-c166-4e36-8709-248a1cee3818'
  globalThis.fetch = async (url, { headers }) => {
    assert.equal(url, `/api/admin/blog/assets/${asset}/thumbnail`)
    assert.equal(headers.Authorization, 'Bearer test-session')
    return new Response(new Uint8Array([1]), { headers: { 'Content-Type': 'image/webp' } })
  }
  assert.equal((await readBlogAsset(asset)).type, 'image/webp')
  globalThis.fetch = async () => new Response('invalid', { headers: { 'Content-Type': 'text/html' } })
  await assert.rejects(readBlogAsset(asset), { code: 'invalid_response' })
  assert.equal(tehranDateToApi('2026-11-29T14:50'), '2026-11-29T11:20:00.000Z')
  assert.equal(tehranDateToPicker('2026-11-29T11:20:00Z'), '2026-11-29T14:50')
})
