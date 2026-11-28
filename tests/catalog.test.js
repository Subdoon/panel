import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { effectScope } from 'vue'
import { useCatalogEditor } from '../src/composables/useCatalogEditor.js'
import { activateAdminSession, clearAdminSession } from '../src/services/adminSession.js'
import { castCatalog, languageCatalog } from '../src/services/catalog.js'
import { castDraft, castPayload } from '../src/utils/casts.js'

const originalFetch = globalThis.fetch
afterEach(() => { clearAdminSession(); globalThis.fetch = originalFetch })

test('retries the failed SEO write against the created cast without duplicating the artist', async () => {
  const permissions = [castCatalog.permissions.create, castCatalog.permissions.createSeo]
  activateAdminSession({ token: 'test', expires_at: null, admin: { effective_permissions: permissions } })
  const scope = effectScope()
  try {
    const editor = scope.run(() => useCatalogEditor({ params: {}, name: 'cast-create' }, {}, castCatalog, castDraft, castPayload))
    Object.assign(editor.draft.value, { name: 'Artist', search_aliases: 'نام دیگر', html_content: '<p>معرفی</p>' })
    Object.assign(editor.draft.value.seo, { title: 'عنوان', description: 'توضیح', keywords: ['هنرمند'] })
    const calls = []
    let record
    globalThis.fetch = async (url, options) => {
      calls.push([options.method, url])
      const data = JSON.parse(options.body)
      if (calls.length === 1) {
        assert.deepEqual(data.search_aliases, ['نام دیگر'])
        record = { ...data, id: '9007199254740993', post_count: null, created_at: null, updated_at: null }
        return Response.json({ message: 'created', data: record }, { status: 201 })
      }
      if (calls.length === 2) return Response.json({ errors: { 'seo.title': ['عنوان را بررسی کنید.'] } }, { status: 422 })
      return Response.json({ message: 'saved', data: { ...record, post_count: 0, ...data } })
    }
    assert.equal(await editor.save(), false)
    assert.equal(editor.state.partial, true)
    assert.equal(editor.state.errors['seo.title'][0], 'عنوان را بررسی کنید.')
    assert.equal(editor.draft.value.search_aliases, 'نام دیگر')
    editor.draft.value.seo.title = 'عنوان اصلاح‌شده'
    assert.equal(await editor.save(), true)
    assert.equal(editor.dirty.value, false)
    assert.deepEqual(calls, [
      ['POST', '/api/admin/casts'],
      ['POST', '/api/admin/casts/9007199254740993/seo-content'],
      ['POST', '/api/admin/casts/9007199254740993/seo-content'],
    ])
  } finally { scope.stop() }
})

test('cast alias editing distinguishes an untouched list from clearing or replacing it', () => {
  const original = castDraft({ name: 'Artist', slug: 'artist', search_aliases: ['نام قدیمی'] })
  assert.deepEqual(castPayload({ ...original }, original), {})
  assert.deepEqual(castPayload({ ...original, search_aliases: '' }, original), { search_aliases: [] })
  assert.deepEqual(castPayload({ ...original, search_aliases: 'الف\nب' }, original), { search_aliases: ['الف', 'ب'] })
  assert.throws(() => castPayload({ ...original, search_aliases: 'الف\nالف' }, original), error => Boolean(error.errors.search_aliases))
})

test('language catalog only uses its documented identity endpoints', async () => {
  assert.equal(languageCatalog.permissions.updateSeo, undefined)
  await assert.rejects(languageCatalog.saveSeo(1, {}, 'PATCH'))
})
