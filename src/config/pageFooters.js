import { pageFooterPermissions } from '../services/pageFooters.js'

export const pageFooterMeta = {
  title: 'پاورقی',
  subtitle: 'مدیریت متن پایین صفحه‌ها و مسیرهای نمایش آن',
  requiredPermission: pageFooterPermissions.list,
  loadingLayout: 'page-footers',
}

const createMeta = {
  title: 'پاورقی جدید',
  subtitle: 'ساخت متن پاورقی و تعیین محل نمایش',
  requiredPermission: pageFooterPermissions.create,
  loadingLayout: 'page-footer-editor',
}
const editorMeta = {
  title: 'جزئیات پاورقی',
  subtitle: 'مشاهده و ویرایش متن، انتشار و مسیرهای نمایش',
  requiredPermission: pageFooterPermissions.show,
  loadingLayout: 'page-footer-editor',
}

const editor = () => import('../pages/PageFooterEditorPage.vue')
export const pageFooterRoutes = [
  { path: '/content/page-footers', name: 'page-footers', component: () => import('../pages/PageFootersPage.vue'), meta: pageFooterMeta },
  { path: '/content/page-footers/create', name: 'page-footer-create', component: editor, meta: createMeta },
  { path: '/content/page-footers/:pageFooterId([1-9]\\d*)/edit', name: 'page-footer-edit', component: editor, meta: editorMeta },
]
