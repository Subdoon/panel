import { computed, reactive, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { visibleCatalogRows } from '../utils/catalogListing.js'
import { canAccess } from '../utils/permissions.js'
import { useAdminRegion } from './useAdminRegion.js'

export function useCatalogList(catalog) {
  const filters = reactive({ q: '', page: 1, per_page: 15 })
  const local = reactive({})
  const sort = reactive({ sort_by: 'name', sort_direction: 'asc' })
  const allowed = action => canAccess(adminPermissions.value, catalog.permissions[action])
  const listing = useAdminRegion(signal => catalog.list(filters, { signal }), () => allowed('list'))
  const statistics = useAdminRegion(signal => catalog.stats({ signal }), () => allowed('stats'))
  const visible = computed(() => visibleCatalogRows(listing.state.data || [], local, sort))

  async function load(page = filters.page) {
    filters.page = page
    const result = await listing.load()
    if (result && result.meta.current_page > result.meta.last_page) return load(result.meta.last_page)
  }
  function search(value) { filters.q = value; return load(1) }
  function resize(value) { filters.per_page = value; return load(1) }
  function reset() {
    for (const field of Object.keys(local)) local[field] = ''
    return search('')
  }
  function sortBy(field) {
    sort.sort_direction = sort.sort_by === field && sort.sort_direction === 'asc' ? 'desc' : 'asc'
    sort.sort_by = field
  }
  watch(() => allowed('list'), value => { if (value) load() }, { immediate: true })
  watch(() => allowed('stats'), value => { if (value) statistics.load() }, { immediate: true })
  return { list: listing.state, stats: statistics.state, filters, local, sort, visible, allowed, load, loadStats: statistics.load, search, resize, reset, sortBy }
}
