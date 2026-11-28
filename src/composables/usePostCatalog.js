import { computed, onScopeDispose, reactive, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { ageRatingCatalog, castCatalog, channelCatalog, countryCatalog, genreCatalog, languageCatalog } from '../services/catalog.js'
import { canAccess } from '../utils/permissions.js'

const catalogs = [ageRatingCatalog, castCatalog, channelCatalog, countryCatalog, genreCatalog, languageCatalog]

export function usePostCatalog(endpoint) {
  const catalog = catalogs.find(item => item.resource === endpoint)
  const state = reactive({ items: [], query: '', page: 0, lastPage: 0, loading: false, loaded: false, error: '' })
  const allowed = computed(() => canAccess(adminPermissions.value, catalog.permissions.list))
  let controller, timer, disposed = false
  async function load({ more = false } = {}) {
    if (!allowed.value || disposed || (more && (state.loading || state.page >= state.lastPage))) return
    clearTimeout(timer); controller?.abort()
    const request = new AbortController(); controller = request
    const page = more ? state.page + 1 : 1, q = state.query
    state.loading = true; state.error = ''
    try {
      const result = await catalog.list({ q, page, per_page: 30 }, { signal: request.signal })
      if (disposed || request.signal.aborted || controller !== request || !allowed.value) return
      const items = more ? [...state.items, ...result.data] : result.data
      state.items = [...new Map(items.map(item => [String(item.id), item])).values()]
      state.page = page; state.lastPage = result.meta.last_page; state.loaded = true
    } catch (error) {
      if (!disposed && !request.signal.aborted && controller === request) state.error = error.message
    } finally { if (!disposed && controller === request) state.loading = false }
  }
  function search(query) {
    clearTimeout(timer); controller?.abort()
    state.query = query; state.items = []; state.page = 0; state.lastPage = 0; state.loading = false; state.loaded = false; state.error = ''
    timer = setTimeout(() => load(), 250)
  }
  function open() { if (!state.loaded && !state.loading) load() }
  watch(allowed, value => { if (!value) { clearTimeout(timer); controller?.abort(); state.items = []; state.loading = false; state.loaded = false; state.error = '' } })
  onScopeDispose(() => { disposed = true; clearTimeout(timer); controller?.abort() })
  return { state, allowed, load, search, open }
}
