import { computed, onScopeDispose, reactive, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { languageCatalog } from '../services/catalog.js'
import { canAccess } from '../utils/permissions.js'
import { languageQuery, languageRouteQuery } from '../utils/languages.js'
import { sortCatalogRows } from '../utils/catalogListing.js'

export function useLanguages(route, router) {
  const initial = languageQuery(route?.query)
  const filters = reactive({ q: initial.q, page: initial.page, per_page: initial.per_page })
  const sort = reactive({ sort_by: initial.sort_by, sort_direction: initial.sort_direction })
  const list = reactive({ data: [], meta: null, loading: false, error: '', status: 0 })
  const stats = reactive({ data: null, loading: false, error: '', status: 0 })
  const allowed = action => canAccess(adminPermissions.value, languageCatalog.permissions[action])
  const visible = computed(() => sortCatalogRows(list.data, sort))
  const returnQuery = computed(() => languageRouteQuery(filters, sort))
  let listController, statsController, disposed = false
  function syncQuery() { if (router) return router.replace({ query: returnQuery.value }) }
  async function load(page = filters.page) {
    listController?.abort(); const request = new AbortController(); listController = request
    Object.assign(list, { data: [], meta: null, error: '', status: 0, loading: false })
    if (!allowed('list')) return
    filters.page = page; list.loading = true
    try {
      const result = await languageCatalog.list(filters, { signal: request.signal })
      if (disposed || request.signal.aborted || request !== listController || !allowed('list')) return
      if (result.meta.current_page > result.meta.last_page) { filters.page = result.meta.last_page; syncQuery(); return load() }
      list.data = result.data; list.meta = result.meta
    } catch (error) {
      if (!disposed && !request.signal.aborted && request === listController) { list.error = error.message; list.status = error.status }
    } finally { if (!disposed && request === listController) list.loading = false }
  }
  async function loadStats() {
    statsController?.abort(); const request = new AbortController(); statsController = request
    Object.assign(stats, { data: null, loading: false, error: '', status: 0 })
    if (!allowed('stats')) return
    stats.loading = true
    try {
      const result = await languageCatalog.stats({ signal: request.signal })
      if (!disposed && !request.signal.aborted && request === statsController && allowed('stats')) stats.data = result.data
    } catch (error) {
      if (!disposed && !request.signal.aborted && request === statsController) { stats.error = error.message; stats.status = error.status }
    } finally { if (!disposed && request === statsController) stats.loading = false }
  }
  function search(value) { filters.q = value; filters.page = 1; syncQuery(); return load() }
  function resize(value) { filters.per_page = value; filters.page = 1; syncQuery(); return load() }
  function changePage(value) { if (list.loading || value === filters.page) return; filters.page = value; syncQuery(); return load() }
  function sortBy(field) {
    sort.sort_direction = sort.sort_by === field && sort.sort_direction === 'asc' ? 'desc' : 'asc'; sort.sort_by = field; syncQuery()
  }
  function changeSort(field) { sort.sort_by = field; syncQuery() }
  function changeDirection(value) { sort.sort_direction = value; syncQuery() }
  function reset() { return search('') }
  if (route) watch(() => route.query, query => {
    const next = languageQuery(query), reload = ['q', 'page', 'per_page'].some(key => next[key] !== filters[key])
    for (const key of ['q', 'page', 'per_page']) filters[key] = next[key]
    sort.sort_by = next.sort_by; sort.sort_direction = next.sort_direction
    if (reload) load()
  })
  watch(() => allowed('list'), value => { if (value) load(); else { listController?.abort(); Object.assign(list, { data: [], meta: null, loading: false, error: '' }) } }, { immediate: true })
  watch(() => allowed('stats'), value => { if (value) loadStats(); else { statsController?.abort(); Object.assign(stats, { data: null, loading: false, error: '' }) } }, { immediate: true })
  onScopeDispose(() => { disposed = true; listController?.abort(); statsController?.abort() })
  return { list, stats, filters, sort, visible, returnQuery, allowed, load, loadStats, search, resize, changePage, sortBy, changeSort, changeDirection, reset }
}
