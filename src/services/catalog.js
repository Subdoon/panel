import { AdminApiError } from './adminAuth.js'
import { authorizedAdminRequest } from './adminSession.js'
import { castTypes } from '../utils/casts.js'

const validId = value => (Number.isSafeInteger(value) && value > 0) || (typeof value === 'string' && /^[1-9]\d*$/.test(value))
const count = value => Number.isSafeInteger(value) && value >= 0
const recordCount = value => count(value) || (typeof value === 'string' && /^\d+$/.test(value))
const nullableText = value => value === null || typeof value === 'string'
const nullableDate = value => value === null || (typeof value === 'string' && Number.isFinite(Date.parse(value)))
const stringList = value => Array.isArray(value) && value.every(item => typeof item === 'string')
const validCast = row => nullableText(row.avatar) && nullableText(row.name_fa)
  && castTypes.some(type => type.value === row.cast_type) && stringList(row.search_aliases)

function invalid() {
  throw new AdminApiError('پاسخ اطلاعات کاتالوگ کامل نیست. دوباره تلاش کنید.', { code: 'invalid_response' })
}

function catalog(resource, parameter, label, extraFields = () => true) {
  const base = `/api/admin/${resource}`
  const detail = `${base}/{${parameter}}`
  const hasSeo = resource !== 'languages'
  const permissions = {
    list: `GET ${base}`, create: `POST ${base}`, stats: `GET ${base}/stats`,
    show: `GET ${detail}`, update: `PATCH ${detail}`,
  }
  if (hasSeo) {
    permissions.createSeo = `POST ${detail}/seo-content`
    permissions.updateSeo = `PATCH ${detail}/seo-content`
  }
  function path(id) {
    if (!validId(id)) throw new Error('شناسهٔ کاتالوگ معتبر نیست.')
    return `${resource}/${id}`
  }
  function validRow(row, created = false) {
    return row && validId(row.id) && typeof row.name === 'string' && typeof row.slug === 'string'
      // On creation Laravel serializes the new model before reading its database defaults.
      && (recordCount(row.post_count) || (created && row.post_count === null))
      && nullableDate(row.created_at) && nullableDate(row.updated_at) && extraFields(row)
  }
  function check(result, { id, seo, mutation } = {}) {
    const row = result.data
    if (!validRow(row, mutation && id == null) || (id != null && String(row.id) !== String(id)) || (mutation && typeof result.message !== 'string')) invalid()
    if (seo && !(row.seo && ['title', 'description', 'canonical_url'].every(key => nullableText(row.seo[key]))
      && (row.seo.keywords === null || stringList(row.seo.keywords)) && nullableText(row.html_content))) invalid()
    return result
  }
  async function list({ q = '', page = 1, per_page = 15 }, { signal } = {}) {
    const query = new URLSearchParams({ page, per_page })
    if (q.trim()) query.set('q', q.trim())
    const result = await authorizedAdminRequest(`${resource}?${query}`, { signal })
    const { data, meta } = result
    if (!Array.isArray(data) || !data.every(row => validRow(row)) || new Set(data.map(row => String(row.id))).size !== data.length
      || !meta || meta.current_page !== page || meta.per_page !== per_page || !count(meta.last_page) || meta.last_page < 1
      || !count(meta.total) || meta.total < data.length || data.length > per_page
      || !['from', 'to'].every(key => meta[key] === null || count(meta[key]))) invalid()
    return result
  }
  async function stats({ signal } = {}) {
    const result = await authorizedAdminRequest(`${resource}/stats`, { signal })
    if (!result.data || !['total_records', 'current_month_records', 'previous_month_records'].every(key => count(result.data[key]))
      || !Number.isFinite(result.data.current_month_growth_percent)) invalid()
    return result
  }
  async function read(id, { signal } = {}) {
    return check(await authorizedAdminRequest(path(id), { signal }), { id, seo: hasSeo })
  }
  async function save(id, body) {
    const result = await authorizedAdminRequest(id == null ? resource : path(id), { method: id == null ? 'POST' : 'PATCH', body })
    return check(result, { id, mutation: true })
  }
  async function saveSeo(id, body, method) {
    if (!hasSeo || !['POST', 'PATCH'].includes(method)) throw new Error('عملیات سئو معتبر نیست.')
    return check(await authorizedAdminRequest(`${path(id)}/seo-content`, { method, body }), { id, seo: true, mutation: true })
  }
  return { resource, idParam: `${parameter}Id`, label, permissions, list, stats, read, save, saveSeo }
}

export const genreCatalog = catalog('genres', 'genre', 'ژانر', row => nullableText(row.thumbnail) && nullableText(row.cover))
export const castCatalog = catalog('casts', 'cast', 'هنرمند', validCast)
export const countryCatalog = catalog('countries', 'country', 'کشور')
export const languageCatalog = catalog('languages', 'language', 'زبان')
export const ageRatingCatalog = catalog('age-ratings', 'ageRating', 'رده سنی')
export const channelCatalog = catalog('streaming-channels', 'streamingChannel', 'شبکه پخش')
