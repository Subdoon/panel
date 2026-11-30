import test from 'node:test'
import assert from 'node:assert/strict'
import { footerDraft, footerPayload } from '../src/utils/pageFooters.js'

test('rejects duplicate targets after normalizing paths and keeps the sitewide prefix', () => {
  const draft = footerDraft({ title: 'راهنما', content: '<p>متن پاورقی</p>', sort_order: '۱۲' })
  draft.targets = [
    { url: 'https://subdoon.ir//movies/?page=2', match_type: 'prefix' },
    { url: '/movies', match_type: 'exact' },
  ]
  assert.throws(() => footerPayload(draft), error => Boolean(error.errors['targets.1.url']))

  draft.targets[1] = { url: '/', match_type: 'prefix' }
  const { targets, sort_order } = footerPayload(draft)
  assert.deepEqual(targets, [
    { url: '/movies', match_type: 'prefix' },
    { url: '/', match_type: 'prefix' },
  ])
  assert.equal(sort_order, 12)
})

test('PATCH keeps unchanged legacy content and targets out of the request', () => {
  const baseline = footerDraft({
    title: 'تماس با ما', description: 'توضیح پیشین', content: '<p>&nbsp;</p>',
    targets: [{ url: '/contact', match_type: 'exact' }],
  })
  const draft = { ...baseline, description: '', status: 'published' }
  assert.deepEqual(footerPayload(draft, baseline), { description: null, status: 'published' })
  assert.throws(() => footerPayload({ ...draft, targets: [] }, baseline), error => Boolean(error.errors.targets))
  assert.throws(() => footerPayload({ ...draft, sort_order: '۴۲۹۴۹۶۷۲۹۶' }, baseline), error => Boolean(error.errors.sort_order))
})
