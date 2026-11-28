export function hasCatalogSeo(item) {
  return Boolean(item && (Object.keys(item.meta || {}).some(key => ['seo_title', 'seo_description', 'seo_keywords', 'seo_canonical_url', 'html_content'].includes(key))
    || item.html_content || Object.values(item.seo || {}).some(value => Array.isArray(value) ? value.length : value)))
}

export function catalogSeoPayload(draft, baseline, method = 'PATCH') {
  const errors = {}, seo = {}, body = {}, complete = method === 'POST'
  for (const key of ['title', 'description', 'canonical_url']) {
    const value = draft.seo[key].trim(), max = key === 'description' ? 500 : key === 'canonical_url' ? 2048 : 255
    if ([...value].length > max) errors[`seo.${key}`] = 'طول مقدار واردشده بیش از حد مجاز است.'
    if (complete && key !== 'canonical_url' && !value) errors[`seo.${key}`] = 'برای ثبت سئو، این فیلد الزامی است.'
    if (key === 'canonical_url' && value) {
      try { const url = new URL(value); if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error() }
      catch { errors['seo.canonical_url'] = 'نشانی کامل و معتبر با http یا https وارد کنید.' }
    }
    if (complete || value !== baseline.seo[key]) seo[key] = value || null
  }
  const words = draft.seo.keywords.map(word => word.trim()).filter(Boolean)
  if (words.some(word => [...word].length > 100)) errors['seo.keywords'] = 'هر کلیدواژه حداکثر ۱۰۰ نویسه دارد.'
  if (complete && !words.length) errors['seo.keywords'] = 'دست‌کم یک کلیدواژه وارد کنید.'
  if (complete || JSON.stringify(words) !== JSON.stringify(baseline.seo.keywords)) seo.keywords = words.length ? words : null
  if (complete && !draft.html_content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, '').trim() && !/<(img|table)\b/i.test(draft.html_content)) errors.html_content = 'محتوای صفحه را بنویسید.'
  if (complete || draft.html_content !== baseline.html_content) body.html_content = draft.html_content.trim() || null
  if (Object.keys(seo).length) body.seo = seo
  if (Object.keys(errors).length) throw Object.assign(new Error('فیلدهای سئو را بررسی کنید.'), { errors })
  return body
}

export function mergeKeywords(current, input) {
  const words = input.split(/[,،\n]/).map(value => value.trim()).filter(Boolean)
  if (words.some(value => [...value].length > 100)) throw new Error('هر کلیدواژه حداکثر ۱۰۰ نویسه دارد.')
  const result = [...current], existing = new Set(current.map(value => value.toLocaleLowerCase('fa-IR')))
  for (const word of words) {
    const key = word.toLocaleLowerCase('fa-IR')
    if (!existing.has(key)) { result.push(word); existing.add(key) }
  }
  return result
}
