import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { adminPermissions, adminProfile, clearAdminSession, refreshAdminProfile } from '../services/adminSession.js'
import { adminManagementPermissions, listAdmins, readAdminStats, mutateAdmin } from '../services/admins.js'
import { canAccess } from '../utils/permissions.js'
import { filterAdminRows } from '../utils/admins.js'
import { useAdminRegion } from './useAdminRegion.js'
import { toast } from '../services/toast.js'

export const canManageAdmin = key => canAccess(adminPermissions.value, adminManagementPermissions[key])
export function canDelegate(grants) {
  const held = adminProfile.value?.effective_permissions || []
  if (held.some(grant => grant.name === '*')) return true
  const ids = new Set(held.map(grant => String(grant.id)))
  return Array.isArray(grants) && grants.every(grant => ids.has(String(grant.id)))
}
export const canManageTarget = admin => canDelegate(admin?.effective_permissions)
export async function refreshManagedSelf(admin) {
  if (String(adminProfile.value?.id) !== String(admin.id)) return
  if (!admin.is_active) { clearAdminSession(); return }
  await refreshAdminProfile()
}
export function useAdmins(route, router) {
  const filters = reactive({ search: '', status: '', sort_by: 'name', sort_direction: 'asc' })
  const page = computed(() => { const value = Number(route.query.page); return Number.isSafeInteger(value) && value > 0 ? value : 1 })
  const perPage = computed(() => [15, 30, 50, 100].includes(Number(route.query.per_page)) ? Number(route.query.per_page) : 15)
  const list = useAdminRegion(signal => listAdmins({ page: page.value, per_page: perPage.value }, { signal }), () => canManageAdmin('list'))
  const stats = useAdminRegion(signal => readAdminStats({ signal }), () => canManageAdmin('stats'))
  const rows = computed(() => filterAdminRows(list.state.data || [], filters))
  const statusTarget = ref(null), statusPending = ref(false)
  let disposed = false
  function changePage(value, size = perPage.value) { if (!Number.isSafeInteger(value) || value < 1) return; return router.push({ name: 'admins', query: { page: String(value), per_page: String(size) } }) }
  function sort(field) { filters.sort_direction = filters.sort_by === field && filters.sort_direction === 'asc' ? 'desc' : 'asc'; filters.sort_by = field }
  function resetFilters() { filters.search = ''; filters.status = '' }
  function refresh() { return Promise.allSettled([list.load(), stats.load()]) }
  async function changeStatus() {
    if (statusPending.value || !statusTarget.value || !canManageAdmin('status') || !canManageTarget(statusTarget.value)) return
    statusPending.value = true
    try {
      const result = await mutateAdmin(statusTarget.value.id, 'status', { is_active: !statusTarget.value.is_active })
      if (disposed) return
      statusTarget.value = null
      toast.success(result.data.is_active ? 'حساب مدیر فعال شد.' : 'حساب مدیر غیرفعال شد.')
      try { await refreshManagedSelf(result.data) } catch (error) { toast.apiError(error) }
      if (!disposed) await refresh()
    } catch (error) { if (!disposed) toast.apiError(error) }
    finally { statusPending.value = false }
  }
  watch([page, perPage, () => canManageAdmin('list')], list.load, { immediate: true })
  watch(() => canManageAdmin('stats'), stats.load, { immediate: true })
  watch(() => canManageAdmin('status'), allowed => { if (!allowed && !statusPending.value) statusTarget.value = null })
  onScopeDispose(() => { disposed = true })
  return { list: list.state, stats: stats.state, loadList: list.load, loadStats: stats.load, filters, page, perPage, rows, changePage, sort, resetFilters, refresh, statusTarget, statusPending, changeStatus, can: canManageAdmin }
}
