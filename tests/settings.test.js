import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { settingByKey } from '../src/config/settings.js'
import { activateAdminSession, clearAdminSession } from '../src/services/adminSession.js'
import { readSetting, saveSetting } from '../src/services/settings.js'
import { settingPayload } from '../src/utils/settings.js'

const payload = (key, value) => settingPayload(settingByKey[key], value)
const originalFetch = globalThis.fetch
afterEach(() => { clearAdminSession(); globalThis.fetch = originalFetch })

test('settings distinguish optional clearing, required text and per-key URL rules', () => {
  assert.equal(payload('site_description', '').value, '')
  assert.equal(payload('site_logo_url', '').value, '')
  assert.equal(payload('site_logo_url', 'https://cdn.example.test/logo.webp').value, 'https://cdn.example.test/logo.webp')
  assert.throws(() => payload('site_logo_url', 'javascript:logo'))
  assert.throws(() => payload('site_name', ' '))
  assert.throws(() => payload('blog.home_title', 'ا'.repeat(256)))
  assert.throws(() => payload('blog.home_meta_description', ''))
  assert.equal(payload('blog.home_image_url', '/images/blog.jpg').value, '/images/blog.jpg')
  for (const value of ['//example.test/img', '/a b', 'data:text/plain,test']) assert.throws(() => payload('blog.home_image_url', value))
  assert.throws(() => payload('site_home_url', '/home'))
  assert.equal(payload('site_home_url', 'https://subdoon.ir').value, 'https://subdoon.ir')
})

test('boolean, code and word-list values retain their wire types', () => {
  assert.deepEqual(payload('maintenance_mode', false), { value_type: 'boolean', value: false })
  assert.throws(() => payload('maintenance_mode', 'false'))
  const code = '<meta name="theme-color" content="#fff">\n'
  assert.deepEqual(payload('head_start_scripts', code), { value_type: 'string', value: code })
  const words = list => payload('subtitle_bad_words', list)
  assert.deepEqual(words([]), { value_type: 'json', value: [] })
  assert.deepEqual(words(['دو\nخط']).value, ['دو\nخط'])
  for (const list of [[''], ['یک', ' یک '], ['a'.repeat(151)], Array(1001).fill('a')]) assert.throws(() => words(list))
})

test('settings use per-key admin requests and reject unrelated or mistyped responses', async () => {
  activateAdminSession({ token: 'fixture', expires_at: null, admin: { effective_permissions: [] } })
  const calls = []
  const item = { id: 1, key: 'blog.home_title', value_type: 'string', value: 'بلاگ', created_at: '2026-11-29T00:00:00Z', updated_at: '2026-11-29T00:00:00Z' }
  globalThis.fetch = async (url, options) => {
    calls.push([url, options.method, options.body])
    return Response.json({ data: item, message: 'ok' })
  }
  assert.deepEqual(await readSetting(item.key), item)
  const body = payload(item.key, item.value)
  assert.deepEqual(await saveSetting(item.key, body), item)
  assert.deepEqual(calls, [
    ['/api/admin/settings/blog.home_title', 'GET', undefined],
    ['/api/admin/settings/blog.home_title', 'PATCH', JSON.stringify(body)],
  ])
  await assert.rejects(readSetting('site_name'), { code: 'invalid_response' })
  item.value = false
  await assert.rejects(readSetting(item.key), { code: 'invalid_response' })
})
