import { normalizeDigits } from './digits.js'
import { slugFromTitle } from './slug.js'
import { postStatuses, postTypes } from './posts.js'
import { validCatalogImagePath } from './catalogImage.js'

export const postFlagOptions = [{ key: 'is_adult', label: 'محتوای بزرگسال' }]
export const streamingStatuses = ['درحال پخش', 'کنسل شده', 'پایان سریال', 'پایان فصل'].map(value => ({ value, label: value }))
export const streamingDays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'].map(value => ({ value, label: value }))
export function postKeywords(value) {
  if (Array.isArray(value)) return value.map(String).map(item => item.trim()).filter(Boolean)
  if (typeof value !== 'string') return []
  try { const parsed = JSON.parse(value); if (Array.isArray(parsed)) return postKeywords(parsed) } catch { /* Plain comma-separated metadata is also supported. */ }
  return value.split(/[,،]/).map(item => item.trim()).filter(Boolean)
}
const metaKeys = ['persian_plot', 'english_plot', 'content', 'runtime_seconds', 'release_end_year', 'release_date', 'thumbnail_path', 'cover_path', 'canonical', 'seo_title', 'seo_description', 'seo_keywords', 'seo_canonical_url', 'update_info']
const fastKeys = ['imdb_rating_count', 'top_ranking', 'streaming_status', 'streaming_day']
export const postRelationOptions = [
  { key: 'genres', endpoint: 'genres', parameter: 'genre', field: 'genre_ids', label: 'ژانرها' },
  { key: 'countries', endpoint: 'countries', parameter: 'country', field: 'country_ids', label: 'کشورها' },
  { key: 'languages', endpoint: 'languages', parameter: 'language', field: 'language_ids', label: 'زبان‌ها' },
  { key: 'streaming_channels', endpoint: 'streaming-channels', parameter: 'streamingChannel', field: 'streaming_channel_ids', label: 'شبکه‌های پخش' },
  { key: 'cast', endpoint: 'cast', parameter: 'cast', catalog: 'casts', field: 'cast', label: 'عوامل اثر' },
]
export const castTypeLabels = { actor: 'بازیگر مرد', actress: 'بازیگر زن', director: 'کارگردان', creator: 'خالق اثر' }
const asText = value => value === null || value === undefined ? '' : Array.isArray(value) ? value.join('، ') : String(value)
function metaText(key, value) {
  if (key === 'release_date' && value && typeof value === 'object') {
    return [value.year, value.month, value.day].filter(part => part != null).map((part, index) => String(part).padStart(index ? 2 : 4, '0')).join('-')
  }
  if (key === 'seo_keywords') return postKeywords(value).join('، ')
  return asText(value)
}

export function postDraft(post = {}) {
  return {
    search_aliases: (post.search_aliases || []).join('\n'),
    title: post.title || '', title_fa: post.title_fa || '', title_original: post.title_original || '', slug: post.slug || '',
    post_type: post.post_type || 'movie', status: post.status || 'draft', imdb_id: post.imdb_id || '',
    imdb_rate: asText(post.imdb_rate), release_year: asText(post.release_year), age_rating_id: asText(post.age_rating?.id),
    meta: Object.fromEntries(metaKeys.map(key => [key, metaText(key, post.meta?.[key])])),
    fast_meta: Object.fromEntries(fastKeys.map(key => [key, asText(post.fast_meta?.[key])])),
    flags: Object.fromEntries(postFlagOptions.map(({ key }) => [key, post.flags?.[key] === true])),
    relations: Object.fromEntries(postRelationOptions.map(({ key }) => [key, (post[key] || []).map(item => ({
      id: String(item.id), name: item.name, ...(key === 'cast' ? { name_fa: item.name_fa, avatar: item.avatar, cast_type: item.cast_type, character_name: asText(item.character_name), episode_count: asText(item.episode_count) } : {}),
    }))])),
  }
}

export function postPayload(draft, original = null) {
  const errors = {}, result = {}, baseline = original ? postDraft(original) : null
  const changed = (key, value, old) => { if (!baseline || JSON.stringify(value) !== JSON.stringify(old)) result[key] = value }
  for (const key of ['title', 'title_fa', 'title_original', 'slug', 'imdb_id']) {
    let value = draft[key].trim()
    if (key === 'slug' && !value) value = slugFromTitle(draft.title, 255)
    if (key === 'imdb_id') value = normalizeDigits(value)
    if (baseline && value === baseline[key]) continue
    if (['title', 'slug'].includes(key) && !value) errors[key] = 'این فیلد الزامی است.'
    if (value.length > (key === 'imdb_id' ? 32 : 255)) errors[key] = 'طول مقدار واردشده بیش از حد مجاز است.'
    if (key === 'imdb_id' && value && !/^tt\d+$/.test(value)) errors[key] = 'شناسه را مانند tt1234567 وارد کنید.'
    changed(key, value || (['title', 'slug'].includes(key) ? '' : null), baseline?.[key]?.trim() || null)
  }
  const aliases = draft.search_aliases.split('\n').map(alias => alias.trim()).filter(Boolean)
  if (aliases.length > 30 || aliases.some(alias => [...alias].length > 255) || new Set(aliases).size !== aliases.length) {
    errors.search_aliases = 'حداکثر ۳۰ نام متفاوت و حداکثر ۲۵۵ نویسه برای هر نام وارد کنید.'
  }
  changed('search_aliases', aliases, original?.search_aliases || [])
  for (const [key, options] of [['post_type', postTypes], ['status', postStatuses]]) {
    if (!options.some(option => option.value === draft[key])) errors[key] = 'گزینه معتبر انتخاب کنید.'
    changed(key, draft[key], baseline?.[key])
  }
  for (const [key, min, max, integer] of [['release_year', 1800, 2100, true], ['imdb_rate', 0, 10, false], ['age_rating_id', 1, Number.MAX_SAFE_INTEGER, true]]) {
    const text = normalizeDigits(draft[key]).trim()
    const exactId = key === 'age_rating_id' && /^[1-9]\d*$/.test(text)
    const value = text ? exactId && !Number.isSafeInteger(Number(text)) ? text : Number(text) : null
    if (text && !exactId && (!/^\d+(?:\.\d+)?$/.test(text) || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isSafeInteger(value)))) errors[key] = 'عدد واردشده معتبر نیست.'
    const old = baseline?.[key] || ''
    changed(key, value, old ? key === 'age_rating_id' && !Number.isSafeInteger(Number(old)) ? old : Number(old) : null)
  }
  const meta = {}
  for (const key of metaKeys) {
    if (baseline && draft.meta[key] === baseline.meta[key]) continue
    const text = draft.meta[key].trim()
    if (key === 'update_info' && (text.length > 255 || /[\r\n]/.test(text))) errors[`meta.${key}`] = 'متن به‌روزرسانی باید تک‌خطی و حداکثر ۲۵۵ نویسه باشد.'
    let value = text || null
    if (['runtime_seconds', 'release_end_year'].includes(key) && text) {
      value = Number(normalizeDigits(text))
      if (!/^\d+$/.test(normalizeDigits(text)) || !Number.isSafeInteger(value) || value < 0 || (key === 'release_end_year' && (value < 1800 || value > 2100))) errors[`meta.${key}`] = 'عدد صحیح معتبر وارد کنید.'
    }
    if (key === 'seo_keywords') {
      value = postKeywords(text)
      if (value.some(item => item.length > 100)) errors[`meta.${key}`] = 'هر کلمه کلیدی حداکثر ۱۰۰ نویسه دارد.'
    }
    if (key === 'release_date' && text) {
      value = normalizeDigits(text)
      const date = new Date(`${value}T00:00:00Z`)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) errors[`meta.${key}`] = 'تاریخ میلادی معتبر مانند 2026-01-20 وارد کنید.'
    }
    if (['thumbnail_path', 'cover_path'].includes(key) && text && (text.length > 2048 || !validCatalogImagePath(text))) errors[`meta.${key}`] = 'مسیر تصویر یا نشانی معتبر http یا https وارد کنید.'
    if (key === 'canonical' && text) { try { if (!['http:', 'https:'].includes(new URL(text).protocol)) throw new Error() } catch { errors['meta.canonical'] = 'نشانی کامل http یا https وارد کنید.' } }
    if (key === 'seo_canonical_url' && text) { try { if (!['http:', 'https:'].includes(new URL(text).protocol)) throw new Error() } catch { errors[`meta.${key}`] = 'نشانی کامل http یا https وارد کنید.' } }
    if (key === 'seo_title' && text.length > 255) errors[`meta.${key}`] = 'حداکثر ۲۵۵ نویسه وارد کنید.'
    if (key === 'seo_description' && text.length > 500) errors[`meta.${key}`] = 'حداکثر ۵۰۰ نویسه وارد کنید.'
    // HTML is sanitized by the shared editor when edited; untouched HTML never enters PATCH.
    if (baseline || value !== null) meta[key] = value
  }
  if (Object.keys(meta).length) result.meta = meta
  {
    const fast = {}
    for (const key of fastKeys) {
      if (draft.post_type === 'movie' && key.startsWith('streaming_')) continue
      if (baseline && draft.fast_meta[key] === baseline.fast_meta[key]) continue
      const text = normalizeDigits(draft.fast_meta[key].trim())
      if (['imdb_rating_count', 'top_ranking'].includes(key)) {
        if (text && (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text)))) errors[`fast_meta.${key}`] = 'عدد صحیح نامنفی معتبر وارد کنید.'
        fast[key] = text ? Number(text) : null
      } else fast[key] = text || null
      if (!baseline && fast[key] === null) delete fast[key]
    }
    if (fast.streaming_status && !streamingStatuses.some(item => item.value === fast.streaming_status)) errors['fast_meta.streaming_status'] = 'وضعیت پخش معتبر انتخاب کنید.'
    if (fast.streaming_day?.length > 255) errors['fast_meta.streaming_day'] = 'حداکثر ۲۵۵ نویسه وارد کنید.'
    if (Object.hasOwn(result, 'imdb_rate') && (baseline || result.imdb_rate !== null)) fast.imdb_rating_value = result.imdb_rate
    if (Object.keys(fast).length) result.fast_meta = fast
  }
  if (baseline) {
    const flags = postFlagChanges(draft, original)
    if (Object.keys(flags).length) result.flags = flags
  }
  if (Object.keys(errors).length) { const error = new Error('فیلدهای مشخص‌شده را بررسی کنید.'); error.errors = errors; throw error }
  return result
}

export function postFlagChanges(draft, original = {}) {
  const baseline = postDraft(original)
  return Object.fromEntries(postFlagOptions.filter(({ key }) => draft.flags[key] !== baseline.flags[key]).map(({ key }) => [key, draft.flags[key]]))
}

// Keep untouched seconds exact; editing minutes accepts seconds as a decimal fraction.
export function runtimeMinutes(seconds) {
  if (seconds === '' || seconds === null || seconds === undefined) return ''
  return String(Number(seconds) / 60)
}
export function runtimeSeconds(minutes) {
  const value = normalizeDigits(String(minutes)).trim()
  if (!value) return ''
  if (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value))) return value
  return String(Math.round(Number(value) * 60))
}

export function postRelationChanges(draft, original) {
  const baseline = postDraft(original || {}), changes = [], errors = {}
  for (const option of postRelationOptions) {
    const normalize = (items, validate = false) => items.map((item, index) => {
      const id = normalizeDigits(String(item.id)).trim()
      const prefix = `relations.${option.key}.${index}`
      if (validate && !/^[1-9]\d*$/.test(id)) errors[`${prefix}.id`] = 'شناسه معتبر وارد کنید.'
      if (option.key !== 'cast') return id
      const character = item.character_name.trim(), episodes = normalizeDigits(item.episode_count).trim()
      if (validate && character.length > 255) errors[`${prefix}.character_name`] = 'حداکثر ۲۵۵ نویسه وارد کنید.'
      if (validate && episodes && (!/^\d+$/.test(episodes) || Number(episodes) > 4294967295)) errors[`${prefix}.episode_count`] = 'تعداد قسمت معتبر وارد کنید.'
      return { id, character_name: character || null, episode_count: episodes ? Number(episodes) : null }
    })
    const current = normalize(draft.relations[option.key]), previous = normalize(baseline.relations[option.key])
    if (JSON.stringify(current) === JSON.stringify(previous)) continue
    normalize(draft.relations[option.key], true)
    const ids = current.map(item => String(item.id ?? item))
    if (new Set(ids).size !== ids.length) errors[`relations.${option.key}`] = 'گزینه تکراری را حذف کنید.'
    const removed = baseline.relations[option.key].map(item => item.id).filter(id => !ids.includes(id))
    const retained = previous.filter(item => ids.includes(String(item.id ?? item)))
    const removalOnly = removed.length > 0 && JSON.stringify(retained) === JSON.stringify(current)
    changes.push({ ...option, removed, removalOnly, body: { [option.field]: current } })
  }
  if (Object.keys(errors).length) { const error = new Error('فیلدهای مشخص‌شده را بررسی کنید.'); error.errors = errors; throw error }
  return changes
}
