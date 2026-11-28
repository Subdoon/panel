import { computed, onScopeDispose, ref, watch } from 'vue'
import { adminPath, loadAssignments, mutateAdmin } from '../services/admins.js'
import { toast } from '../services/toast.js'
import { canDelegate, canManageAdmin, canManageTarget, refreshManagedSelf } from './useAdmins.js'
import { useAdminRegion } from './useAdminRegion.js'

export function useAdminPermissions(props, emit) {
  const selected = ref([]), baseline = ref([]), search = ref(''), pending = ref(false), errors = ref({})
  const roles = computed(() => props.kind === 'roles')
  const readable = computed(() => Array.isArray(props.admin?.[props.kind]) || (!roles.value && canManageAdmin('assigned')))
  const editable = computed(() => readable.value && canManageTarget(props.admin) && (roles.value
    ? canManageAdmin('roleCatalog') && canManageAdmin('roles')
    : canManageAdmin('catalog') && canManageAdmin('sync')))
  const region = useAdminRegion(async signal => {
    const assignedRequest = !roles.value && canManageAdmin('assigned')
      ? loadAssignments(adminPath(props.admin.id, 'permissions'), { signal })
      : { data: props.admin[props.kind] }
    const catalogRequest = editable.value ? loadAssignments(roles.value ? 'roles' : 'permissions', { signal }) : null
    const [assigned, catalog] = await Promise.all([assignedRequest, catalogRequest])
    const choices = catalog?.data.filter(row => canDelegate(roles.value ? row.permissions : [row]))
    return { data: { assigned: assigned.data, catalog: choices ?? [...assigned.data] } }
  }, () => props.open && Boolean(props.admin) && readable.value)
  const dirty = computed(() => props.open && JSON.stringify([...selected.value].sort()) !== JSON.stringify([...baseline.value].sort()))
  const visible = computed(() => (region.state.data?.catalog || []).filter(row => [row.description, row.name, row.endpoint, row.method].some(value => value?.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()))))
  let disposed = false
  async function load() {
    const result = await region.load()
    if (!result || disposed || !region.state.data) return
    selected.value = region.state.data.assigned.map(row => String(row.id)); baseline.value = [...selected.value]
    // Keep assignments missing from the catalog visible and selected.
    const known = new Set(region.state.data.catalog.map(row => String(row.id)))
    region.state.data.catalog.push(...region.state.data.assigned.filter(row => !known.has(String(row.id))))
  }
  function selectVisible(checked) { if (!editable.value || pending.value) return; const ids = visible.value.map(row => String(row.id)); selected.value = checked ? [...new Set([...selected.value, ...ids])] : selected.value.filter(id => !ids.includes(id)) }
  async function save() {
    if (pending.value || !props.open || !editable.value || !region.state.data || region.state.loading || region.state.error) return
    pending.value = true; errors.value = {}
    try {
      const result = await mutateAdmin(props.admin.id, roles.value ? 'roles' : 'sync', roles.value ? { role_ids: selected.value } : { permission_ids: selected.value })
      if (disposed) return
      baseline.value = [...selected.value]
      toast.success(roles.value ? 'نقش‌های مدیر ذخیره شد.' : 'مجوزهای مستقیم مدیر ذخیره شد.'); emit('close'); emit('saved')
      try { await refreshManagedSelf(result.data) } catch (error) { if (!disposed) toast.apiError(error) }
    } catch (error) { if (!disposed) { if (error.status === 422 && Object.keys(error.errors || {}).length) errors.value = error.errors; else toast.apiError(error) } }
    finally { pending.value = false }
  }
  watch([() => props.open, () => props.admin?.id, roles, readable, editable], () => {
    region.reset()
    search.value = ''
    errors.value = {}
    selected.value = []
    baseline.value = []
    if (props.open && readable.value) load()
  }, { immediate: true })
  onScopeDispose(() => { disposed = true })
  return { state: region.state, selected, baseline, search, pending, errors, editable, dirty, visible, load, selectVisible, save }
}
