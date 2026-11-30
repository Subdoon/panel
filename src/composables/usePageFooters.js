import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { pageFooterPermissions, listPageFooters, deletePageFooter } from '../services/pageFooters.js'
import { canAccess } from '../utils/permissions.js'
import { footerQuery, footerRouteQuery } from '../utils/pageFooters.js'
import { toast } from '../services/toast.js'

export function usePageFooters(route, router) {
  const filters = computed(() => footerQuery(route.query))
  const list = reactive({ data: [], meta: null, loading: false, error: '', status: 0 })
  const deleting = ref(false), deleteTarget = ref(null), deleteError = ref('')
  const allowed = action => canAccess(adminPermissions.value, pageFooterPermissions[action])
  const returnQuery = computed(() => footerRouteQuery(filters.value))
  const filterKey = computed(() => JSON.stringify(returnQuery.value))
  const filtered = computed(() => {
    const { search, status, target_url, match_type } = filters.value
    return Boolean(search || status || target_url || match_type)
  })
  let controller, disposed = false
  async function load() {
    controller?.abort(); const request = new AbortController(); controller = request
    Object.assign(list, { data: [], meta: null, error: '', status: 0, loading: false })
    if (!allowed('list')) return
    list.loading = true
    try {
      const result = await listPageFooters(filters.value, { signal: request.signal })
      if (disposed || request.signal.aborted || request !== controller || !allowed('list')) return
      if (result.meta.current_page > result.meta.last_page) return apply({ page: result.meta.last_page }, false)
      list.data = result.data; list.meta = result.meta
    } catch (error) {
      if (!disposed && !request.signal.aborted && request === controller) { list.error = error.message; list.status = error.status }
    } finally { if (!disposed && request === controller) list.loading = false }
  }
  async function apply(values, resetPage = true) {
    const next = footerQuery({ ...filters.value, ...values, ...(resetPage ? { page: 1 } : {}) })
    const query = footerRouteQuery(next)
    if (JSON.stringify(query) !== filterKey.value) await router.replace({ query })
  }
  function reset() { return apply({ search: '', status: '', target_url: '', match_type: '' }) }
  function openDelete(item) { if (!deleting.value && allowed('delete')) { deleteTarget.value = item; deleteError.value = '' } }
  function cancelDelete() { if (!deleting.value) { deleteTarget.value = null; deleteError.value = '' } }
  async function remove() {
    if (deleting.value || !deleteTarget.value || !allowed('delete')) return false
    const item = deleteTarget.value
    deleting.value = true; deleteError.value = ''
    try {
      await deletePageFooter(item.id)
      if (disposed || !allowed('delete') || !allowed('list')) return false
      deleteTarget.value = null; toast.success('پاورقی حذف شد.'); await load(); return true
    } catch (error) {
      if (!disposed && deleteTarget.value?.id === item.id) deleteError.value = error.message
      return false
    } finally { if (!disposed) deleting.value = false }
  }
  watch([() => allowed('list'), filterKey], ([canList]) => {
    if (canList) load()
    else {
      controller?.abort()
      Object.assign(list, { data: [], meta: null, loading: false, error: '' })
      deleteTarget.value = null
    }
  }, { immediate: true })
  watch(() => allowed('delete'), value => { if (!value) deleteTarget.value = null })
  onScopeDispose(() => { disposed = true; controller?.abort() })
  return { list, filters, filtered, returnQuery, allowed, load, apply, reset, deleting, deleteTarget, deleteError, openDelete, cancelDelete, remove }
}
