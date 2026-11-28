import { computed, onScopeDispose, ref, watch } from 'vue'
import { adminPermissions, refreshAdminProfile } from '../services/adminSession.js'
import { deleteRole, listRoles, roleOperations } from '../services/admins.js'
import { toast } from '../services/toast.js'
import { canAccess } from '../utils/permissions.js'
import { normalizeDigits } from '../utils/digits.js'
import { canDelegate } from './useAdmins.js'
import { useAdminRegion } from './useAdminRegion.js'

export function canManageRole(operation, role) {
  return canAccess(adminPermissions.value, roleOperations[operation]) && (!role || canDelegate(role.permissions))
}

export function useRoles(route, router) {
  const page = computed(() => {
    const value = Number(route.query.page)
    return Number.isSafeInteger(value) && value > 0 ? value : 1
  })
  const perPage = computed(() => [15, 30, 50, 100].includes(Number(route.query.per_page)) ? Number(route.query.per_page) : 15)
  const search = ref('')
  const list = useAdminRegion(signal => listRoles({ page: page.value, per_page: perPage.value }, { signal }), () => canManageRole('list'))
  const rows = computed(() => {
    const term = normalizeDigits(search.value.trim()).toLocaleLowerCase()
    return (list.state.data ?? []).filter(role => [role.name, role.id].some(value => normalizeDigits(value).toLocaleLowerCase().includes(term)))
  })
  const removing = ref(null)
  const pending = ref(false)
  let disposed = false
  function changePage(number, size = perPage.value) {
    return router.push({ name: 'roles', query: { page: String(number), per_page: String(size) } })
  }
  async function load() {
    const result = await list.load()
    if (result && page.value > result.meta.last_page) {
      await router.replace({ name: 'roles', query: { ...route.query, page: String(result.meta.last_page) } })
    }
  }
  async function afterMutation(changedExisting) {
    if (changedExisting) {
      try { await refreshAdminProfile() } catch (error) { if (!disposed) toast.apiError(error) }
    }
    if (!disposed) await load()
  }
  async function remove() {
    const role = removing.value
    if (pending.value || !role || !canManageRole('delete', role)) return
    pending.value = true
    try {
      await deleteRole(role.id)
      removing.value = null
      toast.success('نقش حذف شد.')
      await afterMutation(true)
    } catch (error) { if (!disposed) toast.apiError(error) }
    finally { pending.value = false }
  }
  watch([page, perPage, () => canManageRole('list')], load, { immediate: true })
  watch(() => removing.value && canManageRole('delete', removing.value), allowed => {
    if (!allowed) removing.value = null
  })
  onScopeDispose(() => { disposed = true })
  return { list: list.state, rows, search, load, page, perPage, changePage, removing, pending, remove, afterMutation }
}
