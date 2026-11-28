import { blogNavigationItems } from '../config/blogNavigation.js'
import { blogPermissions } from '../services/blog.js'

export const blogRoutes = [
  { path: '/blog', name: 'blog', component: () => import('../pages/BlogHomePage.vue'), meta: { title: 'مقاله‌های بلاگ', subtitle: 'مدیریت تحریریه، پیش‌نویس و انتشار مقاله‌ها', requiredAnyPermissions: blogNavigationItems.flatMap(item => item.meta.requiredAnyPermissions || [item.meta.requiredPermission]), loadingLayout: 'blog-posts' } },
  { path: '/blog/posts/create', name: 'blog-post-create', component: () => import('../pages/BlogPostEditorPage.vue'), meta: { title: 'مقالهٔ تازه', subtitle: 'نوشتن پیش‌نویس مقالهٔ بلاگ', requiredPermission: blogPermissions['posts.store'], loadingLayout: 'blog-editor' } },
  { path: '/blog/posts/:id([1-9]\\d*)', name: 'blog-post-edit', component: () => import('../pages/BlogPostEditorPage.vue'), meta: { title: 'فضای کار مقاله', subtitle: 'ویرایش، انتشار و نسخه‌های مقالهٔ بلاگ', requiredPermission: blogPermissions['posts.show'], loadingLayout: 'blog-editor' } },
  ...['categories', 'series'].map(resource => ({ path: `/blog/${resource}`, name: `blog-${resource}`, component: () => import('../pages/BlogCatalogPage.vue'), meta: { title: resource === 'categories' ? 'دسته‌بندی‌های بلاگ' : 'مجموعه‌های بلاگ', subtitle: 'سازمان‌دهی مقاله‌ها و مسیر مطالعه', blogResource: resource, requiredPermission: blogPermissions[`${resource}.index`], loadingLayout: 'blog-catalog' } })),
  { path: '/blog/comments', name: 'blog-comments', component: () => import('../pages/BlogCommentsPage.vue'), meta: { title: 'دیدگاه‌های بلاگ', subtitle: 'بررسی و پاسخ به دیدگاه‌های مقاله‌ها', requiredPermission: blogPermissions['comments.index'], loadingLayout: 'blog-comments' } },
  { path: '/blog/reminders', name: 'blog-reminders', component: () => import('../pages/BlogRemindersPage.vue'), meta: { title: 'بازبینی‌های بلاگ', subtitle: 'پیگیری موعد بازبینی مقاله‌ها', requiredPermission: blogPermissions['reminders.index'], loadingLayout: 'blog-reminders' } },
  { path: '/blog/assets', name: 'blog-assets', component: () => import('../pages/BlogAssetsPage.vue'), meta: { title: 'تصاویر بلاگ', subtitle: 'گالری خصوصی و بارگذاری تصاویر مقاله‌ها', ...blogNavigationItems.find(item => item.path === '/blog/assets').meta, loadingLayout: 'blog-assets' } },
]
