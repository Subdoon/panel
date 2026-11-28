import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { effectScope } from 'vue'
import { activateAdminSession, clearAdminSession } from '../src/services/adminSession.js'
import { listComments, readComment, saveComment, updateCommentStatus, deleteComment } from '../src/services/comments.js'
import { useCommentReply } from '../src/composables/useCommentReply.js'
import { commentDraft, commentPayload, commentQuery, commentStatusLocked } from '../src/utils/comments.js'

const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch; clearAdminSession() })
const guest = {
  id: 7, post_id: 11, parent_id: null, user_id: null, admin_id: null, body: 'دیدگاه مهمان',
  status: 'pending', mobo_rate: 4, is_spoiler: false, child_count: 0, likes_count: 0, dislikes_count: 0,
  author: { type: 'guest', id: null, name: 'مینا', email: null, avatar: null }, created_at: null, updated_at: null,
}
const login = permissions => activateAdminSession({ token: 'test', expires_at: null, admin: { effective_permissions: permissions } })

test('guest comments pass list and detail validation and all moderation operations use their own routes', async () => {
  login(['*'])
  const calls = []
  globalThis.fetch = async (url, { method, body }) => {
    calls.push([url, method, body])
    const meta = { current_page: 1, last_page: 1, from: 1, to: 1, per_page: 25, total: 1 }
    if (url.includes('?')) return Response.json({ data: [guest], meta })
    if (method === 'DELETE') return Response.json({ message: 'حذف شد' })
    return Response.json({ data: { ...guest, ...JSON.parse(body || '{}') }, message: 'ثبت شد' })
  }
  const filters = commentQuery({ status: 'pending', post_id: '۱۱', per_page: '25' })
  assert.deepEqual((await listComments(filters)).data, [guest])
  assert.deepEqual((await readComment(7)).data, guest)
  await saveComment(7, { body: 'ویرایش' })
  await updateCommentStatus(7, 'approved')
  await deleteComment(7)
  assert.deepEqual(calls, [
    ['/api/admin/comments?page=1&per_page=25&status=pending&post_id=11', 'GET', undefined],
    ['/api/admin/comments/7', 'GET', undefined],
    ['/api/admin/comments/7', 'PATCH', JSON.stringify({ body: 'ویرایش' })],
    ['/api/admin/comments/7/status', 'PATCH', '{"status":"approved"}'],
    ['/api/admin/comments/7', 'DELETE', undefined],
  ])
})

test('quick reply keeps a rejected draft and sends exact numeric IDs with approved status on retry', async () => {
  login(['POST /api/admin/comments'])
  const scope = effectScope()
  try {
    const reply = scope.run(useCommentReply)
    reply.open({ ...guest, post_id: '9007199254740993' })
    reply.body.value = 'پاسخ مدیر'
    const bodies = []
    globalThis.fetch = async (url, { method, body }) => {
      assert.equal(url, '/api/admin/comments')
      assert.equal(method, 'POST')
      bodies.push(body)
      if (bodies.length === 1) return Response.json({ errors: { body: ['متن را بررسی کنید'] } }, { status: 422 })
      return Response.json({ message: 'ثبت شد', data: { ...guest, id: 8, parent_id: 7, admin_id: 1, author: null, status: 'approved' } }, { status: 201 })
    }
    assert.equal(await reply.submit(), false)
    assert.equal(reply.body.value, 'پاسخ مدیر')
    assert.deepEqual(reply.errors.value.body, ['متن را بررسی کنید'])
    const sent = reply.submit()
    assert.equal(await reply.submit(), false)
    assert.equal(await sent, true)
    assert.equal(reply.parent.value, null)
    assert.equal(bodies.length, 2)
    assert.match(bodies[1], /"post_id":9007199254740993\b/)
    assert.equal(JSON.parse(bodies[1]).status, 'approved')
    assert.equal(JSON.parse(bodies[1]).parent_id, 7)
  } finally { scope.stop() }
})

test('editing omits untouched fields and only admin replies lock the moderation status', () => {
  const baseline = commentDraft(guest)
  assert.deepEqual(commentPayload({ ...baseline, mobo_rate: '', is_spoiler: true }, guest, baseline), { mobo_rate: null, is_spoiler: true })
  const reply = { ...guest, parent_id: 3 }
  assert.equal(commentStatusLocked(reply), false)
  assert.equal(commentStatusLocked({ ...reply, admin_id: 1 }), true)
  assert.throws(() => commentPayload({ ...baseline, parent_id: '۷' }, guest), error => Boolean(error.errors.parent_id))
  assert.throws(() => commentPayload({ ...baseline, parent_id: '3' }), error => Boolean(error.errors.status))
})
