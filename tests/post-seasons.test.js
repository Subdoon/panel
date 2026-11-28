import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { activateAdminSession, clearAdminSession } from '../src/services/adminSession.js'
import { readPostSeasons, updateSeason } from '../src/services/postSeasons.js'
import { seasonEpisodes } from '../src/utils/seasonCoverage.js'

const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch; clearAdminSession() })

test('episode coverage includes gaps, multi-language archives and unscheduled episodes only once', () => {
  const season = { expected_episodes: [10, 2, 1, 2], coverage: { fa: [12, 1, 1], en: [1, 10] } }
  assert.deepEqual(seasonEpisodes(season), [
    { number: 1, expected: true, languages: ['en', 'fa'] },
    { number: 2, expected: true, languages: [] },
    { number: 10, expected: true, languages: ['en'] },
    { number: 12, expected: false, languages: ['fa'] },
  ])
  assert.deepEqual(seasonEpisodes({ expected_episodes: [2], coverage: [] }), [{ number: 2, expected: true, languages: [] }])
})

test('season zero and exact post IDs survive reads and returning to automatic mode', async () => {
  activateAdminSession({ token: 'fixture', expires_at: null, admin: { effective_permissions: ['*'] } })
  const row = { number: 0, checked_at: null, automatic: 'unknown', override: 'ended', effective: 'ended', expected_episodes: [], coverage: [] }
  const body = { override: 'auto', reason: 'بازگشت به تشخیص خودکار' }
  const result = { ...row, override: 'auto', effective: 'unknown' }
  const post = '9007199254740993', path = `/api/admin/posts/${post}/subtitle-seasons`
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push([url, options.method, options.body])
    return Response.json(options.method === 'GET' ? { data: [row] } : { data: result, message: 'ذخیره شد.' })
  }
  assert.deepEqual((await readPostSeasons(post)).data, [row])
  assert.deepEqual(await updateSeason(post, 0, body), result)
  assert.deepEqual(calls, [[path, 'GET', undefined], [path + '/0', 'PATCH', JSON.stringify(body)]])
})
