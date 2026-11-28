import { settingByKey } from '../config/settings.js'
import { AdminApiError } from './adminAuth.js'
import { authorizedAdminRequest } from './adminSession.js'

function path(key) {
  if (!Object.hasOwn(settingByKey, key)) throw new Error('کلید تنظیمات ناشناخته است.')
  return `settings/${encodeURIComponent(key)}`
}

function resource(result, key) {
  const item = result.data
  const type = settingByKey[key].type
  const validValue = type === 'json'
    ? Array.isArray(item?.value) && item.value.every(word => typeof word === 'string')
    : typeof item?.value === type
  if (item?.key !== key || item.value_type !== type || !validValue
    || !/^[1-9]\d*$/.test(String(item.id)) || ![item.created_at, item.updated_at].every(date => typeof date === 'string' && Number.isFinite(Date.parse(date)))) {
    throw new AdminApiError('پاسخ تنظیمات با قالب مورد انتظار سازگار نیست.', { code: 'invalid_response' })
  }
  return item
}

export async function readSetting(key, signal) {
  return resource(await authorizedAdminRequest(path(key), { signal }), key)
}

export async function saveSetting(key, body, signal) {
  return resource(await authorizedAdminRequest(path(key), { method: 'PATCH', body, signal }), key)
}
