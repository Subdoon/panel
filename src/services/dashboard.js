import { AdminApiError } from './adminAuth.js'
import { attentionLabels, eventLabels, languageLabels, postTypeLabels, trendMetrics } from '../utils/dashboard.js'
import { authorizedAdminRequest } from './adminSession.js'

export const dashboardEndpoints = {
  summary: 'dashboard/summary',
  trends: 'dashboard/trends',
  topPosts: 'dashboard/top-posts',
  activity: 'dashboard/recent-activity',
  attention: 'dashboard/attention',
}

const isCount = value => Number.isSafeInteger(value) && value >= 0
  || typeof value === 'string' && /^\d+$/.test(value)
const hasCounts = (data, keys) => keys.every(key => isCount(data?.[key]))
const isDateTime = value => typeof value === 'string' && Number.isFinite(Date.parse(value))

function validReport(key, { data, meta }, { period, language, page }) {
  if (key === 'summary') return hasCounts(data, ['users', 'posts', 'published_subtitles', 'views', 'downloads'])
    && hasCounts(data.posts_by_type, Object.keys(postTypeLabels))
    && hasCounts(data.published_subtitles_by_language, Object.keys(languageLabels))
  if (key === 'attention') return hasCounts(data, Object.keys(attentionLabels))
  if (!Array.isArray(data)) return false
  if (key === 'trends') return meta?.period === period && meta.language === (language || null)
    && isDateTime(meta.start_at) && isDateTime(meta.end_at)
    && data.every(day => /^\d{4}-\d{2}-\d{2}$/.test(day?.date) && hasCounts(day, trendMetrics.map(metric => metric.value)))
  if (meta?.current_page !== page || !Number.isSafeInteger(meta.last_page) || meta.last_page < 1
    || !isCount(meta.total) || (data.length && !Number.isSafeInteger(meta.from))) return false
  return data.every(row => {
    if (typeof row?.title !== 'string' || !Object.hasOwn(postTypeLabels, row.post_type)) return false
    if (key === 'topPosts') return isCount(row.id) && isCount(row.downloads)
    return typeof row.event_id === 'string' && Object.hasOwn(eventLabels, row.type)
      && Object.hasOwn(languageLabels, row.language) && isDateTime(row.occurred_at)
  })
}

export async function readDashboard(key, { period = '30d', language = '', page = 1, signal } = {}) {
  const query = new URLSearchParams()
  if (key === 'trends' || key === 'topPosts' || key === 'activity') {
    query.set('period', period)
    if (language) query.set('language', language)
  }
  if (key === 'topPosts' || key === 'activity') {
    query.set('page', page)
    query.set('per_page', 5)
  }
  const path = dashboardEndpoints[key]
  let result
  try {
    result = await authorizedAdminRequest(query.size ? `${path}?${query}` : path, { signal })
  } catch (error) {
    // Dashboard reads have no user-authored fields whose server messages need echoing.
    if (error.status >= 400 && error.status < 500) {
      const message = {
        401: 'نشست مدیریت پایان یافته است.',
        403: 'مجوز مشاهدهٔ این گزارش را ندارید.',
        422: 'فیلترهای انتخاب‌شده پذیرفته نشدند.',
        429: 'تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.',
      }[error.status] || 'دریافت گزارش انجام نشد. دوباره تلاش کنید.'
      throw new AdminApiError(message, { status: error.status, retryAfter: error.retryAfter })
    }
    throw error
  }
  if (!validReport(key, result, { period, language, page })) {
    throw new AdminApiError('پاسخ گزارش کامل نیست. دوباره تلاش کنید.', { code: 'invalid_response' })
  }
  return result
}
