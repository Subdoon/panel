import { authorizedAdminRequest } from './adminSession.js'

export const postContentPermissions = {
  read: 'GET /api/admin/post-content/settings',
  update: 'PATCH /api/admin/post-content/settings',
  status: 'GET /api/admin/posts/{post}/content-review',
  review: 'POST /api/admin/posts/{post}/content-review',
}

export function readPostContentSettings(signal) {
  return authorizedAdminRequest('post-content/settings', { signal })
}

export function savePostContentSettings(body, signal) {
  return authorizedAdminRequest('post-content/settings', { method: 'PATCH', body, signal })
}

function reviewPath(postId) {
  return `posts/${encodeURIComponent(postId)}/content-review`
}

export function readPostContentStatus(postId, signal) {
  return authorizedAdminRequest(reviewPath(postId), { signal })
}

export function queuePostContent(postId, signal) {
  return authorizedAdminRequest(reviewPath(postId), { method: 'POST', signal })
}
