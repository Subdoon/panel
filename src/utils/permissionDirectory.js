import { normalizeDigits } from './digits.js'

export const permissionDefaults = Object.freeze({ q: '', page: 1, per_page: 15 })
export const permissionMethods = Object.freeze([
  { value: '', label: 'همه متدها' },
  ...['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'HEAD', 'OPTIONS'].map(value => ({ value, label: value })),
])
export const permissionSortFields = Object.freeze([
  { value: 'name', label: 'نام دسترسی' }, { value: 'method', label: 'متد' }, { value: 'endpoint', label: 'مسیر' },
])

export function normalizePermissionQuery(values = {}) {
  const result = { ...permissionDefaults }
  if (values.q !== undefined && typeof values.q !== 'string') throw new Error('عبارت جست‌وجو معتبر نیست.')
  result.q = (values.q || '').trim()
  if ([...result.q].length > 255) throw new Error('عبارت جست‌وجو باید حداکثر ۲۵۵ نویسه باشد.')
  for (const [key, max] of [['page', Number.MAX_SAFE_INTEGER], ['per_page', 100]]) {
    const value = values[key] ?? permissionDefaults[key]
    if (!['string', 'number'].includes(typeof value)) throw new Error('صفحه‌بندی معتبر نیست.')
    const raw = normalizeDigits(String(value))
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)) || Number(raw) < 1 || Number(raw) > max) throw new Error('صفحه‌بندی معتبر نیست.')
    result[key] = Number(raw)
  }
  return result
}

export function permissionQuery(values) {
  return Object.fromEntries(Object.entries(normalizePermissionQuery(values))
    .filter(([key, value]) => value !== permissionDefaults[key]).map(([key, value]) => [key, String(value)]))
}

export function visiblePermissions(rows, method, sort) {
  const direction = sort.sort_direction === 'desc' ? -1 : 1
  const field = permissionSortFields.some(option => option.value === sort.sort_by) ? sort.sort_by : 'name'
  return rows.filter(row => !method || row.method?.toUpperCase() === method)
    .sort((a, b) => String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'en') * direction)
}

export function permissionDescriptionPayload(description) {
  if (typeof description !== 'string' || [...description].length > 255) {
    const error = new Error('توضیح دسترسی را بررسی کنید.')
    error.errors = { description: 'توضیح باید حداکثر ۲۵۵ نویسه باشد.' }
    throw error
  }
  return { description: description.trim() || null }
}

export function permissionMethodTone(method) {
  return method === 'GET' ? 'read' : method === 'DELETE' ? 'delete'
    : ['POST', 'PATCH', 'PUT'].includes(method) ? 'write' : 'neutral'
}
