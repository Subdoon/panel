import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { pageFooterPermissions, readPageFooter, savePageFooter } from '../services/pageFooters.js'
import { canAccess } from '../utils/permissions.js'
import { footerDraft, footerPayload, footerQuery, footerRouteQuery } from '../utils/pageFooters.js'
import { toast } from '../services/toast.js'

export function usePageFooterEditor(route, router) {
  const original = ref(null), draft = ref(footerDraft()), baseline = ref(footerDraft()), pending = ref(false)
  const state = reactive({ ready: false, loading: false, error: '', status: 0, errors: {} })
  const routeId = computed(() => route.params.pageFooterId || null), footerId = computed(() => original.value?.id || routeId.value)
  const allowed = action => canAccess(adminPermissions.value, pageFooterPermissions[action])
  const canSave = computed(() => allowed(footerId.value ? 'update' : 'create'))
  const dirty = computed(() => state.ready && JSON.stringify(draft.value) !== JSON.stringify(baseline.value))
  const returnQuery = computed(() => footerRouteQuery(footerQuery(route.query)))
  let controller, disposed = false
  function fill(item) { original.value = item; draft.value = footerDraft(item || {}); baseline.value = footerDraft(item || {}); state.ready = true }
  async function load() {
    controller?.abort(); const request = new AbortController(); controller = request
    original.value = null; draft.value = footerDraft(); pending.value = false
    Object.assign(state, { ready: false, loading: false, error: '', status: 0, errors: {} })
    if (!routeId.value) { if (allowed('create')) fill(null); return }
    if (!allowed('show')) return
    state.loading = true
    try {
      const result = await readPageFooter(routeId.value, { signal: request.signal })
      if (!disposed && !request.signal.aborted && controller === request && allowed('show')) fill(result.data)
    } catch (error) {
      if (!disposed && !request.signal.aborted && controller === request) { state.error = error.status === 404 ? 'پاورقی مورد نظر پیدا نشد.' : error.message; state.status = error.status }
    } finally { if (!disposed && controller === request) state.loading = false }
  }
  async function save() {
    if (pending.value || !state.ready || !canSave.value) return false
    state.errors = {}; let body
    try { body = footerPayload(draft.value, original.value ? baseline.value : null) }
    catch (error) { state.errors = error.errors || { form: error.message }; return false }
    if (!Object.keys(body).length) { baseline.value = JSON.parse(JSON.stringify(draft.value)); return true }
    const revision = controller, idAtStart = routeId.value, action = footerId.value ? 'update' : 'create', submitted = JSON.stringify(draft.value)
    const current = () => !disposed && controller === revision && routeId.value === idAtStart && allowed(action) && (!idAtStart || allowed('show'))
    pending.value = true
    try {
      const result = await savePageFooter(footerId.value, body)
      if (!current()) return false
      original.value = result.data; baseline.value = footerDraft(result.data)
      if (JSON.stringify(draft.value) === submitted) draft.value = footerDraft(result.data)
      state.errors = {}; toast.success(action === 'create' ? 'پاورقی جدید ساخته شد.' : 'تغییرات پاورقی ذخیره شد.')
      pending.value = false
      if (!idAtStart && !dirty.value) {
        if (allowed('show')) await router.replace({ name: 'page-footer-edit', params: { pageFooterId: String(result.data.id) }, query: returnQuery.value })
        else if (allowed('list')) await router.push({ name: 'page-footers', query: returnQuery.value })
      }
      return true
    } catch (error) {
      if (!current()) return false
      if (error.status === 422) state.errors = Object.keys(error.errors || {}).length ? error.errors : { form: error.message }
      else toast.apiError(error)
      return false
    } finally { if (!disposed && controller === revision) pending.value = false }
  }
  watch([routeId, () => allowed(routeId.value ? 'show' : 'create')], load, { immediate: true })
  for (const key of ['title', 'description', 'content', 'status', 'sort_order']) {
    watch(() => draft.value[key], () => { delete state.errors[key] })
  }
  onScopeDispose(() => { disposed = true; controller?.abort() })
  return { original, draft, state, pending, routeId, footerId, dirty, canSave, returnQuery, allowed, load, save }
}
