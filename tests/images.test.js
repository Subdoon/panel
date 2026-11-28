import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { activateAdminSession, clearAdminSession, hasAdminSession } from '../src/services/adminSession.js'
import { imageSources, readImage, uploadImage } from '../src/services/images.js'

const originalFetch = globalThis.fetch
const asset = {
  id: '1c4551b2-613d-4a8e-914d-531e8ba956c3', title: 'جلد مقاله', alt: 'جلد مقاله',
  url: 'https://other.example/image', thumbnail_url: 'https://other.example/thumbnail', variants: [],
}
function login(...permissions) {
  activateAdminSession({ token: 'test-token', expires_at: null, admin: { effective_permissions: permissions } })
}
afterEach(() => { globalThis.fetch = originalFetch; clearAdminSession() })

test('legacy images use the dedicated thumbnail route while variant-only accounts get existing variants', async () => {
  login('GET /api/admin/blog/assets/{asset}/thumbnail')
  const [thumbnail] = imageSources(asset)
  globalThis.fetch = async (url, options) => {
    assert.equal(url, `/api/admin/blog/assets/${asset.id}/thumbnail`)
    assert.equal(options.headers.Authorization, 'Bearer test-token')
    return new Response(Uint8Array.from([1, 2]), { headers: { 'Content-Type': 'image/webp' } })
  }
  assert.deepEqual([...await (await readImage(thumbnail)).bytes()], [1, 2])
  login('GET /api/admin/blog/assets/{asset}/variants/{variant}')
  assert.deepEqual(imageSources(asset), [])
  const [small] = imageSources({ ...asset, variants: [{ name: 'small', url: 'https://other.example/v' }] })
  assert.equal(small.path, `blog/assets/${asset.id}/variants/small`)
})

test('binary reads reject non-image success responses and preserve the session on a permission denial', async () => {
  login('*')
  const [main] = imageSources(asset)
  globalThis.fetch = async () => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } })
  await assert.rejects(readImage(main), { code: 'invalid_response' })
  globalThis.fetch = async () => Response.json({ message: 'denied' }, { status: 403 })
  await assert.rejects(readImage(main), { status: 403 })
  assert.equal(hasAdminSession(), true)
})

test('upload sends the original file and nested crop fields as multipart form data', async () => {
  login('*')
  const file = new File(['sample'], 'sample.png', { type: 'image/png' })
  globalThis.fetch = async (url, { body, method, headers }) => {
    assert.equal(url, '/api/admin/blog/assets')
    assert.equal(method, 'POST')
    assert.equal(headers['Content-Type'], undefined)
    assert.equal(body.get('image').name, 'sample.png')
    assert.equal(body.get('alt'), asset.alt)
    assert.equal(body.has('caption'), false)
    assert.deepEqual(['x', 'y', 'width', 'height'].map(key => body.get(`crop[${key}]`)), ['1', '2', '30', '40'])
    return Response.json({ data: asset, message: 'ok' }, { status: 201 })
  }
  assert.deepEqual(await uploadImage({ file, alt: asset.alt, caption: '', crop: { x: 1, y: 2, width: 30, height: 40 } }), asset)
})
