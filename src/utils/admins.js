import { normalizeDigits } from './digits.js'

export const validAdminId = value => (typeof value === 'string' && /^[1-9]\d*$/.test(value)) || (Number.isSafeInteger(value) && value > 0)
export function adminDraft(admin = null) {
  return { name: admin?.name || '', email: admin?.email || '', password: '', password_confirmation: '', is_active: admin?.is_active ?? true }
}
function invalid(errors) { const error = new Error('فیلدهای مشخص‌شده را بررسی کنید.'); error.errors = errors; throw error }
export function adminPayload(draft, mode, original = null) {
  const errors = {}, body = {}
  if (mode !== 'password') {
    for (const key of ['name', 'email']) {
      const value = draft[key].trim()
      if (!value || value.length > 255) errors[key] = key === 'name' ? 'نام مدیر را با حداکثر ۲۵۵ نویسه وارد کنید.' : 'ایمیل معتبر با حداکثر ۲۵۵ نویسه وارد کنید.'
      else if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors.email = 'نشانی ایمیل معتبر وارد کنید.'
      else if (mode === 'create' || value !== original?.[key]) body[key] = value
    }
  }
  if (mode !== 'edit') {
    if (draft.password.length < 8) errors.password = 'رمز عبور باید حداقل ۸ نویسه باشد.'
    if (!draft.password_confirmation || draft.password !== draft.password_confirmation) errors.password_confirmation = 'تکرار رمز عبور با رمز جدید یکسان نیست.'
    body.password = draft.password; body.password_confirmation = draft.password_confirmation
  }
  if (mode === 'create') body.is_active = draft.is_active
  if (Object.keys(errors).length) invalid(errors)
  return body
}
export function filterAdminRows(rows, { search = '', status = '', sort_by = 'name', sort_direction = 'asc' }) {
  const normalize = value => normalizeDigits(value).normalize('NFKC').toLocaleLowerCase('fa').replace(/ي/g, 'ی').replace(/ك/g, 'ک')
  const query = normalize(search.trim()), direction = sort_direction === 'desc' ? -1 : 1
  return rows.filter(row => (!status || row.is_active === (status === 'active')) && (!query || [row.name, row.email, row.id].some(value => normalize(value).includes(query))))
    .sort((a, b) => {
      let comparison
      if (['roles', 'permissions'].includes(sort_by)) comparison = (a[sort_by]?.length ?? 0) - (b[sort_by]?.length ?? 0)
      else comparison = String(a[sort_by] ?? '').localeCompare(String(b[sort_by] ?? ''), 'fa', { numeric: true })
      return comparison * direction
    })
}
