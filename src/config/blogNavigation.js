import { blogPermissions as permissions } from '../services/blog.js'

export const blogNavigationItems = [
  { path: '/blog', label: 'مقاله‌ها', icon: 'document-text', meta: { requiredAnyPermissions: [permissions['posts.index'], permissions['posts.store']] } },
  { path: '/blog/categories', label: 'دسته‌بندی‌ها', icon: 'hierarchy-2', meta: { requiredPermission: permissions['categories.index'] } },
  { path: '/blog/series', label: 'مجموعه‌ها', icon: 'book-open', meta: { requiredPermission: permissions['series.index'] } },
  { path: '/blog/comments', label: 'دیدگاه‌ها', icon: 'message-text', meta: { requiredPermission: permissions['comments.index'] } },
  { path: '/blog/reminders', label: 'بازبینی‌ها', icon: 'timer', meta: { requiredPermission: permissions['reminders.index'] } },
  { path: '/blog/assets', label: 'تصاویر', icon: 'gallery', meta: { requiredAnyPermissions: [permissions['assets.index'], permissions['assets.store']] } },
]
