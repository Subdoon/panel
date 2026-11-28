import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { toast } from '../services/toast.js'
import { hasCatalogSeo, catalogSeoPayload } from '../utils/catalogSeo.js'
import { canAccess } from '../utils/permissions.js'

export function useCatalogEditor(route, router, catalog, makeDraft, identityPayload) {
  const original = ref(null)
  const draft = ref(makeDraft())
  const baseline = ref(makeDraft())
  const pending = ref(false)
  const state = reactive({ ready: false, loading: false, error: '', status: 0, errors: {}, partial: false })
  const routeId = computed(() => route.params[catalog.idParam] || null)
  const recordId = computed(() => original.value?.id ?? routeId.value)
  const allowed = action => canAccess(adminPermissions.value, catalog.permissions[action])
  const canIdentity = computed(() => allowed(recordId.value ? 'update' : 'create'))
  const seoMethod = computed(() => {
    if (hasCatalogSeo(original.value) && allowed('updateSeo')) return 'PATCH'
    if (allowed('createSeo')) return 'POST'
    return allowed('updateSeo') ? 'PATCH' : null
  })
  const canSeo = computed(() => Boolean(seoMethod.value))
  const canSave = computed(() => canIdentity.value || Boolean(recordId.value && canSeo.value))
  const dirty = computed(() => state.ready && JSON.stringify(draft.value) !== JSON.stringify(baseline.value))
  let request

  function fill(item) {
    original.value = item
    draft.value = makeDraft(item || {})
    baseline.value = makeDraft(item || {})
  }

  async function load() {
    request?.abort()
    const current = new AbortController()
    request = current
    fill(null)
    Object.assign(state, { ready: false, loading: false, error: '', status: 0, errors: {}, partial: false })
    if (!routeId.value) { state.ready = allowed('create'); return }
    if (!allowed('show')) return
    state.loading = true
    try {
      const result = await catalog.read(routeId.value, { signal: current.signal })
      if (!current.signal.aborted && allowed('show')) { fill(result.data); state.ready = true }
    } catch (error) {
      if (!current.signal.aborted) {
        state.error = error.status === 404 ? `${catalog.label} مورد نظر پیدا نشد.` : error.message
        state.status = error.status
      }
    } finally { if (request === current) state.loading = false }
  }

  async function save() {
    if (pending.value || !state.ready || !canSave.value) return false
    const current = request
    const isCurrent = () => !current.signal.aborted && state.ready && (!routeId.value || allowed('show'))
    const identityAction = recordId.value ? 'update' : 'create'
    const method = seoMethod.value
    const seoAction = method === 'POST' ? 'createSeo' : 'updateSeo'
    let identity, content
    state.errors = {}
    try {
      identity = canIdentity.value ? identityPayload(draft.value, original.value ? baseline.value : null) : {}
      const contentChanged = draft.value.html_content !== baseline.value.html_content || JSON.stringify(draft.value.seo) !== JSON.stringify(baseline.value.seo)
      content = method && contentChanged ? catalogSeoPayload(draft.value, baseline.value, method) : {}
    } catch (error) { state.errors = error.errors || { form: error.message }; return false }
    if (!Object.keys(identity).length && !Object.keys(content).length) return true
    pending.value = true
    try {
      if (Object.keys(identity).length) {
        const { data } = await catalog.save(recordId.value, identity)
        if (!isCurrent() || !allowed(identityAction)) return false
        original.value = { ...original.value, ...data }
        const saved = makeDraft(data)
        // Retain the acknowledged ID and identity fields if saving SEO fails.
        for (const key of Object.keys(saved)) {
          if (key !== 'seo' && key !== 'html_content') draft.value[key] = baseline.value[key] = saved[key]
        }
        state.partial = Boolean(Object.keys(content).length)
      }
      if (Object.keys(content).length) {
        if (!allowed(seoAction)) { state.errors.form = 'مجوز ذخیرهٔ سئو تغییر کرده است.'; return false }
        const { data } = await catalog.saveSeo(recordId.value, content, method)
        if (!isCurrent() || !allowed(seoAction)) return false
        fill(data)
      }
      state.partial = false
      toast.success(identityAction === 'create' ? `${catalog.label} جدید ثبت شد.` : `تغییرات ${catalog.label} ذخیره شد.`)
      pending.value = false
      if (!routeId.value && !dirty.value) {
        if (allowed('show')) await router.replace({ name: route.name.replace(/-create$/, '-edit'), params: { [catalog.idParam]: String(recordId.value) } })
        else if (allowed('list')) await router.push({ name: catalog.resource })
      }
      return true
    } catch (error) {
      if (isCurrent()) {
        if (error.status === 422) state.errors = Object.keys(error.errors || {}).length ? error.errors : { form: error.message }
        else toast.apiError(error)
      }
      return false
    } finally { if (request === current) pending.value = false }
  }
  watch([routeId, () => allowed('show')], load, { immediate: true })
  onScopeDispose(() => request?.abort())
  return { original, draft, pending, state, recordId, routeId, allowed, canIdentity, canSeo, seoMethod, dirty, canSave, load, save }
}
