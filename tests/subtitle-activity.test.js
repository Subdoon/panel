import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activityFilters, activityQuery } from '../src/utils/subtitleActivity.js'

test('report filters preserve special seasons and exact title IDs in the URL', () => {
  const { values, errors } = activityFilters({
    post_id: '۹۰۰۷۱۹۹۲۵۴۷۴۰۹۹۳', season_number: '۰', episode_number: '۰۲', type: 'downloaded', q: ' عنوان ',
  })
  assert.deepEqual(errors, {})
  assert.deepEqual(activityQuery(values), { post_id: '9007199254740993', season_number: '0', episode_number: '2', type: 'downloaded', q: 'عنوان' })
})

test('report rejects incompatible scopes and malformed URL filters before requesting data', () => {
  assert.ok(activityFilters({ episode_number: '1' }).errors.season_number)
  assert.ok(activityFilters({ post_type: 'movie', season_number: '0' }).errors.post_type)
  assert.ok(activityFilters({ page: ['1', '2'] }).errors.page)
  assert.ok(activityFilters({ season_number: '65536' }).errors.season_number)
  assert.ok(activityFilters({ type: 'published' }).errors.type)
  assert.ok(activityFilters({ post_id: '9999999999999999999' }).errors.post_id)
})
