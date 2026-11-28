import { authorizedAdminRequest } from './adminSession.js'
import { AdminApiError } from './adminAuth.js'
import { activityQuery, activityTypes } from '../utils/subtitleActivity.js'
import { languageLabels, postTypeLabels } from '../utils/dashboard.js'
import { validAdminId } from '../utils/admins.js'

export const subtitleActivityMeta = {
  title: 'گزارش فعالیت زیرنویس‌ها', subtitle: 'بازدید آثار و دانلود زیرنویس به تفکیک فصل و قسمت',
  requiredPermission: 'GET /api/admin/subtitle-activity', loadingLayout: 'list',
}

export async function readSubtitleActivity(filters, signal) {
  const query = new URLSearchParams({ ...activityQuery(filters), per_page: '20' })
  const result = await authorizedAdminRequest(`subtitle-activity?${query}`, { signal })
  const { data, meta } = result
  const numberOrNull = value => value === null || Number.isSafeInteger(value)
  if (!Array.isArray(data) || meta?.current_page !== Number(filters.page) || !Number.isSafeInteger(meta.total)
    || !Number.isSafeInteger(meta.last_page) || meta.last_page < 1 || !numberOrNull(meta.from) || !numberOrNull(meta.to)
    || !data.every(row => typeof row?.event_id === 'string' && validAdminId(row.post_id) && typeof row.title === 'string'
      && Object.hasOwn(postTypeLabels, row.post_type) && Object.hasOwn(activityTypes, row.type)
      && typeof row.occurred_at === 'string' && Number.isFinite(Date.parse(row.occurred_at))
      && numberOrNull(row.season_number) && numberOrNull(row.episode_number)
      && (row.language === null || Object.hasOwn(languageLabels, row.language)))) {
    throw new AdminApiError('پاسخ گزارش فعالیت کامل نیست. دوباره تلاش کنید.', { code: 'invalid_response' })
  }
  return result
}
