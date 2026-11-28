import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { languageCatalog } from '../services/catalog.js'
import { canAccess } from '../utils/permissions.js'
import { languageDraft, languagePayload, languageQuery, languageRouteQuery } from '../utils/languages.js'
import { toast } from '../services/toast.js'

export function useLanguageEditor(route, router) {
  const original = ref(null), draft = ref(languageDraft()), baseline = ref(languageDraft()), pending = ref(false)
  const state = reactive({ ready: false, loading: false, error: '', status: 0, errors: {} })
  const routeId = computed(() => route.params.languageId || null), languageId = computed(() => original.value?.id || routeId.value)
  const allowed = action => canAccess(adminPermissions.value, languageCatalog.permissions[action])
  const canSave = computed(() => allowed(languageId.value ? 'update' : 'create'))
  const dirty = computed(() => state.ready && JSON.stringify(draft.value) !== JSON.stringify(baseline.value))
  const returnQuery = computed(() => languageRouteQuery(languageQuery(route.query)))
  let controller, disposed = false
  function fill(item) { original.value = item; draft.value = languageDraft(item); baseline.value = languageDraft(item); state.ready = true }
  async function load() {
    controller?.abort(); const request = new AbortController(); controller = request
    original.value = null; draft.value = languageDraft(); pending.value = false
    Object.assign(state, { ready: false, loading: false, error: '', status: 0, errors: {} })
    if (!routeId.value) { if (allowed('create')) fill(null); return }
    if (!allowed('show')) return
    state.loading = true
    try {
      const result = await languageCatalog.read(routeId.value, { signal: request.signal })
      if (!disposed && !request.signal.aborted && controller === request && allowed('show')) fill(result.data)
    } catch (error) {
      if (!disposed && !request.signal.aborted && controller === request) { state.error = error.status === 404 ? 'زبان مورد نظر پیدا نشد.' : error.message; state.status = error.status }
    } finally { if (!disposed && controller === request) state.loading = false }
  }
  async function save() {
    if (pending.value || !state.ready || !canSave.value) return false
    state.errors = {}; let body
    try { body = languagePayload(draft.value, original.value ? baseline.value : null) }
    catch (error) { state.errors = error.errors || {}; return false }
    if (!Object.keys(body).length) return true
    const revision = controller, idAtStart = routeId.value, action = languageId.value ? 'update' : 'create', submitted = { ...draft.value }
    const current = () => !disposed && controller === revision && routeId.value === idAtStart && canSave.value && (!idAtStart || allowed('show'))
    pending.value = true
    try {
      const result = await languageCatalog.save(languageId.value, body)
      if (!current() || !allowed(action)) return false
      original.value = result.data
      const saved = languageDraft(result.data)
      for (const key of ['name', 'slug']) { if (draft.value[key] === submitted[key]) draft.value[key] = saved[key]; baseline.value[key] = saved[key] }
      state.errors = {}
      toast.success(action === 'create' ? 'زبان جدید ساخته شد.' : 'تغییرات زبان ذخیره شد.')
      pending.value = false
      if (!idAtStart && !dirty.value) {
        if (allowed('show')) await router.replace({ name: 'language-edit', params: { languageId: String(result.data.id) }, query: returnQuery.value })
        else if (allowed('list')) await router.push({ name: 'languages', query: returnQuery.value })
      }
      return true
    } catch (error) {
      if (!current()) return false
      if (error.status === 422) state.errors = Object.keys(error.errors || {}).length ? error.errors : { form: error.message }
      else toast.apiError(error)
      return false
    } finally { if (!disposed && controller === revision) pending.value = false }
  }
  watch(routeId, load, { immediate: true })
  watch(() => allowed('show'), value => { if (routeId.value) { if (value) load(); else { controller?.abort(); fill(null); state.ready = false; state.loading = false } } })
  onScopeDispose(() => { disposed = true; controller?.abort() })
  return { original, draft, state, pending, routeId, languageId, dirty, canSave, returnQuery, allowed, load, save }
}
