export function settingDirty(state) {
  return state.ready && (Array.isArray(state.input)
    ? Boolean(state.wordDraft?.trim()) || JSON.stringify(state.input) !== JSON.stringify(state.initial)
    : state.input !== state.initial)
}

export function emptyInput(field) {
  if (field.type === 'json') return []
  return field.type === 'boolean' ? null : ''
}

function validUrl(value, relative) {
  if (/[\s\\]/u.test(value) || [...value].some(char => char.charCodeAt(0) < 32)) return false
  if (relative && value.startsWith('/') && !value.startsWith('//')) return true
  if (!/^https?:\/\//i.test(value)) return false
  try { return Boolean(new URL(value).hostname) } catch { return false }
}

export function settingPayload(field, input) {
  let value = input
  if (field.type === 'boolean') {
    if (typeof value !== 'boolean') throw new Error('وضعیت فعال یا غیرفعال را انتخاب کنید.')
  } else if (field.type === 'json') {
    if (!Array.isArray(value) || value.length > 1000) throw new Error('حداکثر ۱۰۰۰ عبارت وارد کنید.')
    value = value.map(word => word.trim())
    if (value.some(word => !word || [...word].length > 150)) throw new Error('هر عبارت باید بین ۱ تا ۱۵۰ نویسه داشته باشد.')
    if (new Set(value).size !== value.length) throw new Error('این عبارت در فهرست تکراری است.')
  } else {
    if (typeof value !== 'string' || (field.required && !value.trim())) throw new Error('مقدار این تنظیم را وارد کنید.')
    if ([...value].length > field.maxLength) throw new Error(`حداکثر ${field.maxLength.toLocaleString('fa-IR')} نویسه وارد کنید.`)
    if (field.url) {
      value = value.trim()
      if (value && !validUrl(value, field.relative)) throw new Error(field.relative ? 'مسیر داخلی یا نشانی کامل HTTP یا HTTPS وارد کنید.' : 'نشانی کامل HTTP یا HTTPS وارد کنید.')
    }
  }
  return { value_type: field.type, value }
}

export function settingsSearch(value) {
  return value.normalize('NFKC').toLocaleLowerCase('fa').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c]+/g, '')
}
