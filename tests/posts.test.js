import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { effectScope } from 'vue'
import { usePostEditor } from '../src/composables/usePostEditor.js'
import { activateAdminSession, clearAdminSession } from '../src/services/adminSession.js'
import { postDraft, postPayload } from '../src/utils/postEditor.js'
import { normalizeImdbId, normalizePostFilters } from '../src/utils/posts.js'

const originalFetch = globalThis.fetch
afterEach(() => { clearAdminSession(); globalThis.fetch = originalFetch })

const post = {
  id: '9007199254740993', post_type: 'tv_show', status: 'draft', title: 'Example', slug: 'example',
  title_fa: null, title_original: null, imdb_id: null, imdb_rate: '8.5', release_year: 2024,
  search_aliases: ['نام جایگزین'], created_at: null, updated_at: null,
  meta: { release_date: { year: 2024, month: 2, day: 9 }, content: '<p>متن قدیمی</p>' },
}
const ok = data => Response.json({ message: 'ذخیره شد.', data })
function login(permissions) {
  activateAdminSession({ token: 'test', expires_at: null, admin: { effective_permissions: permissions } })
}

test('editor preserves scraped dates and untouched metadata while explicitly clearing aliases', () => {
  const draft = postDraft(post)
  assert.equal(draft.meta.release_date, '2024-02-09')
  assert.deepEqual(postPayload(draft, post), {})
  draft.search_aliases = ''
  draft.flags.is_adult = true
  assert.deepEqual(postPayload(draft, post), { search_aliases: [], flags: { is_adult: true } })
  draft.search_aliases = 'duplicate\nduplicate'
  assert.throws(() => postPayload(draft, post), error => Boolean(error.errors.search_aliases))
  assert.equal(normalizePostFilters({ age_rating_id: '۹۰۰۷۱۹۹۲۵۴۷۴۰۹۹۳' }).age_rating_id, post.id)
  assert.equal(normalizeImdbId('https://www.imdb.com/title/tt۱۲۳۴۵/'), 'tt12345')
})

test('a failed cast sync after creation retries only the unsaved cast with exact numeric IDs', async () => {
  login(['POST /api/admin/posts', 'PUT /api/admin/posts/{post}/cast'])
  const scope = effectScope()
  const calls = []
  try {
    const editor = scope.run(() => usePostEditor({ params: {} }, {}))
    editor.draft.value.title = 'Example'
    editor.draft.value.relations.cast = [{ id: post.id, name: 'Artist', episode_count: '۲', character_name: 'Lead' }]
    globalThis.fetch = async (url, options) => {
      calls.push([options.method, url])
      if (calls.length === 1) return ok({ ...post, cast: [] })
      assert.match(options.body, /"id":9007199254740993/)
      if (calls.length === 2) return Response.json({ errors: { 'cast.0.character_name': ['نام نقش را بررسی کنید.'] } }, { status: 422 })
      return ok({ ...post, cast: [{ id: post.id, name: 'Artist', episode_count: 2, character_name: 'Lead' }] })
    }
    assert.equal(await editor.save(), false)
    assert.equal(editor.postId.value, post.id)
    assert.ok(editor.state.errors['relations.cast.0.character_name'])
    assert.equal(editor.draft.value.relations.cast[0].character_name, 'Lead')
    assert.equal(await editor.save(), true)
    assert.deepEqual(calls, [
      ['POST', '/api/admin/posts'],
      ['PUT', `/api/admin/posts/${post.id}/cast`],
      ['PUT', `/api/admin/posts/${post.id}/cast`],
    ])
  } finally { scope.stop() }
})

test('a removal-only admin can clear the final genres and resume after a partial DELETE failure', async () => {
  login(['GET /api/admin/posts/{post}', 'DELETE /api/admin/posts/{post}/genres/{genre}'])
  const scope = effectScope()
  const calls = []
  let genres = [{ id: 1, name: 'First' }, { id: 2, name: 'Second' }]
  globalThis.fetch = async (url, options) => {
    if (options.method === 'GET') return ok({ ...post, genres })
    assert.equal(options.method, 'DELETE')
    const id = Number(url.split('/').at(-1))
    calls.push(id)
    if (calls.length === 2) return Response.json({}, { status: 503 })
    genres = genres.filter(item => item.id !== id)
    return ok({ ...post, genres })
  }
  try {
    const editor = scope.run(() => usePostEditor({ params: { postId: post.id } }, {}))
    await editor.load()
    assert.equal(editor.canCore.value, false)
    editor.draft.value.relations.genres = []
    assert.equal(await editor.save(), false)
    assert.equal(editor.dirty.value, true)
    assert.equal(await editor.save(), true)
    assert.equal(editor.dirty.value, false)
    assert.deepEqual(calls, [1, 2, 2])
  } finally { scope.stop() }
})

test('IMDb refresh keeps local edits and accepts fresh server metadata as the new baseline', async () => {
  login(['GET /api/admin/posts/{post}', 'PATCH /api/admin/posts/{post}', 'POST /api/admin/posts/{post}/refresh-from-imdb'])
  const scope = effectScope()
  const refreshed = { ...post, imdb_id: 'tt123', imdb_rate: '9.0', meta: { ...post.meta, persian_plot: 'توضیح تازه' } }
  globalThis.fetch = async (url, options) => {
    if (options.method === 'GET') return ok(post)
    assert.equal(url, `/api/admin/posts/${post.id}/refresh-from-imdb`)
    assert.deepEqual(JSON.parse(options.body), { imdb_id: 'tt123' })
    return ok(refreshed)
  }
  try {
    const editor = scope.run(() => usePostEditor({ params: { postId: post.id } }, {}))
    await editor.load()
    editor.draft.value.imdb_id = 'tt123'
    editor.draft.value.title = 'Local title'
    assert.equal(await editor.refreshFromImdb(), true)
    assert.equal(editor.draft.value.imdb_rate, '9.0')
    assert.equal(editor.draft.value.meta.persian_plot, 'توضیح تازه')
    assert.deepEqual(postPayload(editor.draft.value, editor.original.value), { title: 'Local title' })
  } finally { scope.stop() }
})
