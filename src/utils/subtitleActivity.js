import { normalizeDigits } from './digits.js'
import { postTypes } from './posts.js'

export const activityTypes = { viewed: 'بازدید', downloaded: 'دانلود' }
export const activityDefaults = { q: '', post_type: '', type: '', post_id: '', season_number: '', episode_number: '', page: '1' }

export function activityFilters(input) {
  const values = { ...activityDefaults }, errors = {}
  for (const key of Object.keys(values)) {
    if (input[key] === undefined) continue
    if (!['number', 'string'].includes(typeof input[key])) errors[key] = 'یک مقدار معتبر وارد کنید.'
    else values[key] = String(input[key]).trim()
  }
  if ([...values.q].length > 160) errors.q = 'عنوان باید حداکثر ۱۶۰ نویسه باشد.'
  if (values.type && !Object.hasOwn(activityTypes, values.type)) errors.type = 'نوع رویداد معتبر نیست.'
  if (values.post_type && !postTypes.some(row => row.value === values.post_type)) errors.post_type = 'نوع اثر معتبر نیست.'
  for (const key of ['post_id', 'season_number', 'episode_number', 'page']) values[key] = normalizeDigits(values[key])
  if (values.post_id && (!/^[1-9]\d{0,18}$/.test(values.post_id) || BigInt(values.post_id) > 9223372036854775807n)) errors.post_id = 'شناسهٔ اثر معتبر نیست.'
  if (values.season_number && (!/^\d+$/.test(values.season_number) || Number(values.season_number) > 65535)) errors.season_number = 'شمارهٔ فصل باید بین ۰ تا ۶۵۵۳۵ باشد.'
  if (values.episode_number && (!/^\d+$/.test(values.episode_number) || Number(values.episode_number) < 1 || Number(values.episode_number) > 65535)) errors.episode_number = 'شمارهٔ قسمت باید بین ۱ تا ۶۵۵۳۵ باشد.'
  if (values.episode_number && !values.season_number) errors.season_number = 'برای انتخاب قسمت، شمارهٔ فصل را وارد کنید.'
  if (values.post_type === 'movie' && (values.season_number || values.episode_number)) errors.post_type = 'فیلتر فصل و قسمت برای سریال و مینی‌سریال است.'
  if (!/^[1-9]\d*$/.test(values.page) || Number(values.page) > 2147483647) errors.page = 'شمارهٔ صفحه معتبر نیست.'
  for (const key of ['season_number', 'episode_number']) {
    if (values[key] && !errors[key]) values[key] = String(Number(values[key]))
  }
  return { values, errors }
}

export function activityQuery(values) {
  return Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== activityDefaults[key] && value !== ''))
}
