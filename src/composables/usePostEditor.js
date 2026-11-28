import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { postPermissions, postRelationPermission, readPost, savePostAge, savePost, syncPostRelation, refreshPostFromImdb, refreshPostPermission } from '../services/posts.js'
import { canAccess } from '../utils/permissions.js'
import { postDraft, postPayload, postRelationChanges, postRelationOptions, postFlagChanges } from '../utils/postEditor.js'
import { toast } from '../services/toast.js'

export function usePostEditor(route, router) {
  const original = ref(null), draft = ref(postDraft()), baseline = ref(''), pending = ref(false), refreshing = ref(false), createdId = ref(null)
  const state = reactive({ loading: false, error: '', status: 0, ready: false, errors: {}, saveNotice: '' })
  const postId = computed(() => route.params.postId || createdId.value || null)
  const permitted = permission => canAccess(adminPermissions.value, permission)
  const canCore = computed(() => permitted(postPermissions[postId.value ? 'update' : 'create']))
  const canAge = computed(() => canCore.value || Boolean(postId.value && (permitted(postPermissions.assignAge) || permitted(postPermissions.clearAge))))
  const canRelation = (key, remove = false) => Boolean(postId.value || canCore.value) && permitted(postRelationPermission(key, remove))
  const canSave = computed(() => canAge.value || postRelationOptions.some(({ key }) => canRelation(key) || canRelation(key, true)))
  const canRefresh = computed(() => Boolean(postId.value) && canAccess(adminPermissions.value, refreshPostPermission))
  const dirty = computed(() => state.ready && JSON.stringify(draft.value) !== baseline.value)
  let controller, disposed = false
  function setPost(post) { original.value = post; draft.value = postDraft(post || {}); baseline.value = JSON.stringify(draft.value); state.ready = true }
  async function load() {
    if (pending.value) return
    controller?.abort()
    const request = new AbortController(); controller = request
    Object.assign(state, { loading: false, error: '', status: 0, ready: false, errors: {}, saveNotice: '' })
    original.value = null
    if (!postId.value) { setPost(null); return }
    if (!canAccess(adminPermissions.value, postPermissions.show)) return
    state.loading = true
    try { const result = await readPost(postId.value, { signal: request.signal }); if (controller === request && !request.signal.aborted && !disposed) setPost(result.data) }
    catch (error) { if (request.signal.aborted || disposed) return; state.error = error.status === 404 ? 'این پست دیگر در دسترس نیست.' : error.message; state.status = error.status }
    finally { if (controller === request && !disposed) state.loading = false }
  }
  async function save() {
    if (pending.value || !state.ready || !canSave.value) return false
    state.errors = {}; state.saveNotice = ''
    let body, relations, age
    try {
      body = postPayload(draft.value, original.value)
      relations = postRelationChanges(draft.value, original.value)
      if (!postId.value && Object.keys(postFlagChanges(draft.value)).length && !canAccess(adminPermissions.value, postPermissions.update)) state.errors.flags = 'برای ثبت ویژگی‌ها پس از ساخت پست، مجوز ویرایش لازم است.'
      if (postId.value && !canCore.value && Object.hasOwn(body, 'age_rating_id')) {
        age = body.age_rating_id
        delete body.age_rating_id
        if (!permitted(postPermissions[age === null ? 'clearAge' : 'assignAge'])) state.errors.age_rating_id = 'مجوز این تغییر رده سنی را ندارید.'
      }
      if (postId.value && Object.keys(body).length && !canAccess(adminPermissions.value, postPermissions.update)) state.errors.title = 'مجوز ذخیره مشخصات پست را ندارید.'
      for (const relation of relations) {
        // Laravel requires a non-empty array for PUT. Clearing a relationship uses its DELETE operation.
        relation.detach = relation.removalOnly && (!relation.body[relation.field].length || !canRelation(relation.key))
        if (!canRelation(relation.key, relation.detach)) state.errors[`relations.${relation.key}`] = 'مجوز ذخیره تغییرات این بخش را ندارید.'
      }
      if (Object.keys(state.errors).length) return false
    } catch (error) { state.errors = error.errors || {}; return false }
    if (!Object.keys(body).length && !relations.length && age === undefined) return true
    pending.value = true
    const initialId = postId.value, revision = controller
    let id = initialId
    const current = () => !disposed && controller === revision && state.ready
    let saved = false, activeRelation = null
    try {
      if (Object.keys(body).length) {
        const result = await savePost(id, body)
        if (!current()) return false
        // Acknowledge core fields without discarding unsaved relationship drafts.
        const retained = draft.value.relations, retainedFlags = draft.value.flags
        setPost({ ...original.value, ...result.data })
        draft.value.relations = retained
        if (!id) {
          id = result.data.id; createdId.value = id
          draft.value.flags = retainedFlags
        }
        saved = true
      }
      const flags = postFlagChanges(draft.value, original.value)
      if (Object.keys(flags).length) {
        if (!current() || !canAccess(adminPermissions.value, postPermissions.update)) return false
        const response = await savePost(id, { flags })
        if (!current() || !canAccess(adminPermissions.value, postPermissions.update)) return false
        original.value = { ...original.value, flags: response.data.flags }
        draft.value.flags = postDraft(response.data).flags
        baseline.value = JSON.stringify(postDraft(original.value))
        saved = true
      }
      if (age !== undefined) {
        if (!permitted(postPermissions[age === null ? 'clearAge' : 'assignAge'])) return false
        const { data } = await savePostAge(id, age)
        if (!current()) return false
        original.value = { ...original.value, age_rating: data.age_rating }
        draft.value.age_rating_id = postDraft(data).age_rating_id
        baseline.value = JSON.stringify(postDraft(original.value))
        saved = true
      }
      for (const relation of relations) {
        activeRelation = relation
        const removals = relation.detach ? relation.removed : [null]
        for (const removeId of removals) {
          if (!current()) return false
          if (!canRelation(relation.key, relation.detach)) {
            state.errors[`relations.${relation.key}`] = 'مجوز ذخیره تغییرات این بخش را ندارید.'
            if (saved) state.saveNotice = 'بخشی از تغییرات ذخیره شد؛ موارد ذخیره‌نشده در فرم باقی مانده‌اند.'
            return false
          }
          const { data } = await syncPostRelation(id, relation.key, relation.body, { removeId })
          if (!current()) return false
          original.value = { ...original.value, [relation.key]: data[relation.key] }
          baseline.value = JSON.stringify(postDraft(original.value))
          saved = true
        }
        draft.value.relations[relation.key] = postDraft(original.value).relations[relation.key]
      }
      toast.success(initialId ? 'تغییرات پست ذخیره شد.' : 'پست جدید با موفقیت ساخته شد.')
      pending.value = false
      if (!route.params.postId) {
        if (permitted(postPermissions.show)) await router.replace({ name: 'post-edit', params: { postId: id } })
        else if (canAccess(adminPermissions.value, postPermissions.list)) await router.push('/posts')
        else { createdId.value = null; setPost(null) }
      }
      return true
    } catch (error) {
      if (!current()) return false
      if (saved) state.saveNotice = 'بخشی از تغییرات ذخیره شد؛ موارد ذخیره‌نشده در فرم باقی مانده‌اند. دوباره ذخیره کنید.'
      if (error.status === 422 && !Object.keys(error.errors || {}).length) state.errors = { form: error.message }
      else if (error.status === 422) state.errors = activeRelation
        ? Object.fromEntries(Object.entries(error.errors).map(([key, value]) => [`relations.${activeRelation.key}${key === activeRelation.field ? '' : `.${key.replace(new RegExp(`^${activeRelation.field}\\.?`), '')}`}`, value]))
        : error.errors
      else toast.apiError(error)
      return false
    } finally { if (controller === revision && !disposed) pending.value = false }
  }
  async function refreshFromImdb() {
    if (pending.value || !state.ready || !canRefresh.value) return false
    const id = postId.value, revision = controller, before = postDraft(original.value), retained = JSON.parse(JSON.stringify(draft.value))
    state.errors = {}; state.saveNotice = ''
    pending.value = true; refreshing.value = true
    const current = () => !disposed && controller === revision && postId.value === id && canRefresh.value && state.ready
    try {
      const result = await refreshPostFromImdb(id, retained.imdb_id)
      if (!current()) return false
      setPost(result.data)
      // Refresh updates the server baseline, while every locally edited field stays a draft.
      for (const key of Object.keys(before)) {
        if (['meta', 'fast_meta', 'flags', 'relations'].includes(key)) {
          for (const field of Object.keys(before[key])) if (JSON.stringify(retained[key][field]) !== JSON.stringify(before[key][field])) draft.value[key][field] = retained[key][field]
        } else if (retained[key] !== before[key]) draft.value[key] = retained[key]
      }
      toast.success('اطلاعات پست از IMDb به‌روز شد؛ تغییرات ذخیره‌نشده شما در فرم باقی مانده‌اند.')
      return true
    } catch (error) {
      if (!current()) return false
      if (error.status === 422 || error.errors?.imdb_id) state.errors = Object.keys(error.errors || {}).length ? error.errors : { imdb_id: error.message }
      else toast.apiError(error)
      return false
    } finally { if (controller === revision && !disposed) { refreshing.value = false; pending.value = false } }
  }
  watch(() => route.params.postId, () => { createdId.value = null; controller?.abort(); pending.value = false; refreshing.value = false; load() }, { immediate: true })
  watch(adminPermissions, () => {
    if (route.params.postId && !permitted(postPermissions.show)) { controller?.abort(); original.value = null; state.ready = false; state.loading = false }
  })
  onScopeDispose(() => { disposed = true; controller?.abort() })
  return { original, draft, dirty, pending, refreshing, state, canCore, canAge, canRelation, canSave, canRefresh, postId, load, save, refreshFromImdb }
}
