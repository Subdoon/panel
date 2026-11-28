import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { commentPermissions, readComment, saveComment } from '../services/comments.js'
import { commentDraft, commentId, commentPayload, commentQuery, commentRouteQuery } from '../utils/comments.js'
import { canAccess } from '../utils/permissions.js'
import { toast } from '../services/toast.js'

export function useCommentEditor(route, router) {
  const original = ref(null), replyParent = ref(null), draft = ref(commentDraft()), baseline = ref(commentDraft()), pending = ref(false)
  const state = reactive({ ready: false, loading: false, error: '', status: 0, errors: {} })
  const routeId = computed(() => route.params.commentId || null), commentIdValue = computed(() => original.value?.id ?? routeId.value)
  const allowed = action => canAccess(adminPermissions.value, commentPermissions[action])
  const canSave = computed(() => allowed(commentIdValue.value ? 'update' : 'create'))
  const dirty = computed(() => state.ready && JSON.stringify(draft.value) !== JSON.stringify(baseline.value))
  const returnQuery = computed(() => commentRouteQuery(commentQuery(route.query)))
  let controller, disposed = false
  function fill(item, parent = null) {
    original.value = item; replyParent.value = parent; draft.value = commentDraft(item)
    if (!item) {
      draft.value.post_id = parent ? String(parent.post_id) : commentId(route.query.reply_post) || commentId(route.query.post_id)
      draft.value.parent_id = parent ? String(parent.id) : commentId(route.query.reply_to)
    }
    baseline.value = { ...draft.value }; state.ready = true
  }
  async function load() {
    controller?.abort(); const request = controller = new AbortController()
    original.value = null; replyParent.value = null; draft.value = commentDraft()
    Object.assign(state, { ready: false, loading: false, error: '', status: 0, errors: {} })
    const isEdit = Boolean(routeId.value), parent = commentId(route.query.reply_to)
    if (!allowed(isEdit ? 'show' : 'create')) return
    if (!isEdit && (!parent || !allowed('show'))) { fill(null); return }
    state.loading = true
    try {
      const result = await readComment(isEdit ? routeId.value : parent, { signal: request.signal })
      if (disposed || request !== controller || request.signal.aborted || !allowed(isEdit ? 'show' : 'create')) return
      if (isEdit) fill(result.data)
      else if (allowed('show')) fill(null, result.data)
    } catch (error) {
      if (!disposed && request === controller && !request.signal.aborted) {
        state.error = error.status === 404 ? 'کامنت مورد نظر پیدا نشد یا حذف شده است.' : error.message; state.status = error.status
      }
    } finally { if (!disposed && controller === request) state.loading = false }
  }
  async function save() {
    if (pending.value || !state.ready || !canSave.value) return false
    state.errors = {}; let body
    try { body = commentPayload(draft.value, original.value, original.value ? baseline.value : null) }
    catch (error) { state.errors = error.errors || { form: error.message }; return false }
    if (!Object.keys(body).length) return true
    const revision = controller, idAtStart = routeId.value, action = commentIdValue.value ? 'update' : 'create', submitted = { ...draft.value }
    const current = () => !disposed && controller === revision && routeId.value === idAtStart && allowed(action) && (!idAtStart || allowed('show'))
    pending.value = true
    try {
      const result = await saveComment(commentIdValue.value, body)
      if (!current()) return false
      original.value = result.data
      const saved = commentDraft(result.data)
      for (const key of Object.keys(saved)) { if (draft.value[key] === submitted[key]) draft.value[key] = saved[key]; baseline.value[key] = saved[key] }
      toast.success(action === 'create' ? body.parent_id ? 'پاسخ مدیر ثبت و کامنت والد تأیید شد.' : 'کامنت مدیر ثبت شد.' : 'تغییرات کامنت ذخیره شد.')
      pending.value = false
      if (!idAtStart && !dirty.value) {
        if (allowed('show')) await router.replace({ name: 'comment-edit', params: { commentId: String(result.data.id) }, query: returnQuery.value })
        else if (allowed('list')) await router.push({ name: 'comments', query: returnQuery.value })
        else fill(null, replyParent.value)
      }
      return true
    } catch (error) {
      if (!current()) return false
      if (error.status === 422) state.errors = Object.keys(error.errors || {}).length ? error.errors : { form: error.message }
      else toast.apiError(error)
      return false
    } finally { if (!disposed && controller === revision) pending.value = false }
  }
  // Query-only navigation must not overwrite an open draft.
  watch([routeId, () => allowed(routeId.value ? 'show' : 'create')], load, { immediate: true })
  watch(() => allowed('show'), value => {
    if (value || routeId.value) return
    replyParent.value = null
    if (state.loading && allowed('create')) { controller?.abort(); state.loading = false; fill(null) }
  })
  onScopeDispose(() => { disposed = true; controller?.abort() })
  return { original, replyParent, draft, state, pending, commentIdValue, dirty, canSave, returnQuery, allowed, load, save }
}
