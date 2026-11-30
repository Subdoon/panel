import { normalizeDigits, toPersianDigits } from './digits.js'

export const footerStatuses = [{ value: 'draft', label: 'پیش‌نویس' }, { value: 'published', label: 'منتشرشده' }]
export const footerMatchTypes = [{ value: 'exact', label: 'فقط همین صفحه' }, { value: 'prefix', label: 'این صفحه و زیرمسیرها' }]
export const footerPageSizes = [15, 25, 50, 100].map(value => ({ value, label: `${toPersianDigits(value)} مورد` }))
export const footerStatusLabel = value => footerStatuses.find(item => item.value === value)?.label || '—'
export const footerMatchLabel = target => target.url === '/' && target.match_type === 'prefix' ? 'همهٔ سایت' : footerMatchTypes.find(item => item.value === target.match_type)?.label || '—'
const numberFormat = new Intl.NumberFormat('fa-IR')
export const footerNumber = value => numberFormat.format(value)
const maxSortOrder = 4_294_967_295

export function normalizeFooterPath(value) {
  let path = String(value ?? '').trim()
  if (!path || /[\s\\]/.test(path)) throw new Error('مسیر را بدون فاصله و با / شروع کنید؛ یا نشانی کامل http/https را وارد کنید.')
  if (/^https?:\/\//i.test(path)) {
    try { const url = new URL(path); if (!url.hostname) throw new Error() }
    catch { throw new Error('نشانی کامل معتبر نیست.') }
    path = path.replace(/^https?:\/\/[^/?#]+/i, '').split(/[?#]/)[0] || '/'
  }
  if (!path.startsWith('/')) throw new Error('مسیر باید با / شروع شود؛ مانند /privacy-policy.')
  path = path.replace(/\/+/g, '/').replace(/\/+$/, '') || '/'
  if ([...path].length > 512) throw new Error('مسیر نباید بیشتر از ۵۱۲ نویسه باشد.')
  return path
}
export function footerDraft(item = {}) {
  return {
    title: item.title ?? '', description: item.description ?? '', content: item.content ?? '',
    status: item.status ?? 'draft', sort_order: String(item.sort_order ?? 0),
    targets: item.targets?.map(target => ({ url: target.url, match_type: target.match_type })) ?? [{ url: '', match_type: 'exact' }],
  }
}
export function footerPayload(draft, baseline = null) {
  const errors = {}
  const sort = normalizeDigits(draft.sort_order).trim()
  const body = {
    title: draft.title.trim(), description: draft.description.trim() || null, content: draft.content.trim(),
    status: draft.status, sort_order: Number(sort),
  }
  if (baseline) {
    const previous = {
      title: baseline.title.trim(), description: baseline.description.trim() || null, content: baseline.content.trim(),
      status: baseline.status, sort_order: Number(normalizeDigits(baseline.sort_order)),
    }
    for (const key of Object.keys(body)) {
      if (body[key] === previous[key]) delete body[key]
    }
  }
  if ('title' in body && (!body.title || [...body.title].length > 255)) errors.title = 'عنوانی بین ۱ تا ۲۵۵ نویسه وارد کنید.'
  if (body.description && [...body.description].length > 500) errors.description = 'توضیح نباید بیشتر از ۵۰۰ نویسه باشد.'
  if ('content' in body && (!body.content.replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;/g, '').trim()
    && !/<(img|table)\b/i.test(body.content))) errors.content = 'متن پاورقی را بنویسید.'
  if ('status' in body && !footerStatuses.some(item => item.value === body.status)) errors.status = 'وضعیت انتشار را انتخاب کنید.'
  if ((!baseline || sort !== normalizeDigits(baseline.sort_order).trim()) && (!/^\d+$/.test(sort) || Number(sort) > maxSortOrder)) {
    errors.sort_order = 'یک عدد صحیح بین ۰ و ۴٬۲۹۴٬۹۶۷٬۲۹۵ وارد کنید.'
  }
  if (!baseline || JSON.stringify(draft.targets) !== JSON.stringify(baseline.targets)) {
    if (!draft.targets.length) errors.targets = 'حداقل یک مسیر نمایش مشخص کنید.'
    const seen = new Set()
    const targets = draft.targets.map((target, index) => {
      let url = target.url
      try {
        url = normalizeFooterPath(url)
        if (seen.has(url)) errors[`targets.${index}.url`] = 'این مسیر قبلاً اضافه شده است.'
        seen.add(url)
      } catch (error) {
        errors[`targets.${index}.url`] = error.message
      }
      if (!footerMatchTypes.some(item => item.value === target.match_type)) errors[`targets.${index}.match_type`] = 'محدوده نمایش را انتخاب کنید.'
      return { url, match_type: target.match_type }
    })
    if (JSON.stringify(targets) !== JSON.stringify(baseline?.targets)) body.targets = targets
  }
  if (Object.keys(errors).length) throw Object.assign(new Error('فیلدهای مشخص‌شده را اصلاح کنید.'), { errors })
  return body
}

export function footerExcerpt(html) {
  const template = document.createElement('template')
  template.innerHTML = html
  template.content.querySelectorAll('script, style, iframe, object, svg, math, template').forEach(node => node.remove())
  const words = template.content.textContent.replace(/\s+/g, ' ').trim()
  return words.length > 180 ? `${words.slice(0, 180).trimEnd()}…` : words
}
const text = value => typeof value === 'string' ? value : ''
export function footerQuery(query = {}) {
  return {
    search: text(query.search).trim().slice(0, 255), status: footerStatuses.some(item => item.value === query.status) ? query.status : '',
    target_url: text(query.target_url).trim().slice(0, 512), match_type: footerMatchTypes.some(item => item.value === query.match_type) ? query.match_type : '',
    page: /^[1-9]\d*$/.test(query.page) && Number.isSafeInteger(Number(query.page)) ? Number(query.page) : 1,
    per_page: footerPageSizes.some(item => item.value === Number(query.per_page)) ? Number(query.per_page) : 15,
  }
}
export function footerRouteQuery(filters) {
  return Object.fromEntries(Object.entries(filters).filter(([key, value]) => value !== '' && !(key === 'page' && value === 1) && !(key === 'per_page' && value === 15)).map(([key, value]) => [key, String(value)]))
}
