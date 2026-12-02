import { authorizedAdminRequest } from './adminSession.js'

export const postSeoPermissions = {
  read: 'GET /api/admin/post-seo/settings',
  update: 'PATCH /api/admin/post-seo/settings',
  review: 'POST /api/admin/posts/{post}/seo-review',
}

export function readPostSeoSettings(signal) {
  return authorizedAdminRequest('post-seo/settings', { signal })
}

export function savePostSeoSettings(body, signal) {
  return authorizedAdminRequest('post-seo/settings', { method: 'PATCH', body, signal })
}

export function queuePostSeo(postId, signal) {
  return authorizedAdminRequest(`posts/${encodeURIComponent(postId)}/seo-review`, { method: 'POST', signal })
}
