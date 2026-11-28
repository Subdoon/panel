import { normalizeDigits, toPersianDigits } from './digits.js'
import { blogCommentStatuses } from './blog.js'

export const blogCommentPageSizes = [20, 40, 60, 100].map(value => ({ value: String(value), label: toPersianDigits(value) }))
const scalar = value => typeof value === 'string' ? normalizeDigits(value).trim() : ''
export function blogCommentId(value) {
  const text = scalar(String(value ?? ''))
  return /^[1-9]\d*$/.test(text) && Number.isSafeInteger(Number(text)) ? text : ''
}
export function normalizeBlogCommentId(value) {
  if (!String(value).trim()) return ''
  const id = blogCommentId(value)
  if (!id) throw new Error('شناسه باید عدد صحیح مثبت باشد.')
  return id
}
export function blogCommentQuery(query = {}) {
  return {
    status: blogCommentStatuses.some(item => item.value === query.status) ? query.status : '',
    post_id: blogCommentId(scalar(query.post_id)),
    parent_id: blogCommentId(scalar(query.parent_id)),
    unanswered: query.unanswered === true || query.unanswered === '1',
    page: Number(blogCommentId(scalar(query.page))) || 1,
    per_page: blogCommentPageSizes.some(item => item.value === scalar(query.per_page)) ? scalar(query.per_page) : '20',
  }
}
export function blogCommentRouteQuery(filters) {
  return Object.fromEntries(Object.entries({
    status: filters.status, post_id: filters.post_id, parent_id: filters.parent_id,
    unanswered: filters.unanswered ? '1' : '', page: filters.page > 1 ? String(filters.page) : '',
    per_page: filters.per_page !== '20' ? filters.per_page : '',
  }).filter(([, value]) => value !== ''))
}
