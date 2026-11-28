import { computed, reactive, ref, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { directoryPermissions, listPermissions, readPermissionStats } from '../services/permissions.js'
import { normalizePermissionQuery, permissionDefaults, permissionQuery, visiblePermissions } from '../utils/permissionDirectory.js'
import { canAccess } from '../utils/permissions.js'
import { useAdminRegion } from './useAdminRegion.js'

export function usePermissions(route, router) {
  const method = ref('')
  const sort = reactive({ sort_by: 'name', sort_direction: 'asc' })
  const can = key => canAccess(adminPermissions.value, directoryPermissions[key])
  const parsed = computed(() => {
    try { return { filters: normalizePermissionQuery(route.query), error: '' } }
    catch (error) { return { filters: permissionDefaults, error: error.message } }
  })
  const filters = computed(() => parsed.value.filters)
  const queryError = computed(() => parsed.value.error)
  const listing = useAdminRegion(signal => listPermissions(filters.value, { signal }), () => can('list') && !queryError.value)
  const statistics = useAdminRegion(signal => readPermissionStats({ signal }), () => can('stats'))
  const visible = computed(() => visiblePermissions(listing.state.data || [], method.value, sort))
  const location = values => ({ name: 'permissions', query: permissionQuery(values) })

  async function load() {
    const result = await listing.load()
    if (result && result.meta.current_page > result.meta.last_page) {
      await router.replace(location({ ...filters.value, page: result.meta.last_page }))
    }
  }
  function setFilter(key, value) { return router.push(location({ ...filters.value, [key]: value, page: 1 })) }
  function changePage(page) {
    if (listing.state.loading || !listing.state.meta || page < 1 || page > listing.state.meta.last_page) return
    return router.push(location({ ...filters.value, page }))
  }
  function reset() { method.value = ''; return router.push(location({})) }
  function sortBy(field) {
    sort.sort_direction = sort.sort_by === field && sort.sort_direction === 'asc' ? 'desc' : 'asc'
    sort.sort_by = field
  }
  function refresh() { return Promise.allSettled([load(), statistics.load()]) }
  watch([parsed, () => can('list')], load, { immediate: true })
  watch(() => can('stats'), statistics.load, { immediate: true })
  return { list: listing.state, stats: statistics.state, filters, queryError, method, sort, visible, can, load, loadStats: statistics.load, refresh, setFilter, reset, changePage, sortBy }
}
