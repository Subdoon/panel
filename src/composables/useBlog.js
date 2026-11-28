import { computed, onScopeDispose, reactive, ref, toRaw, toValue, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { blogPermissions, getBlog, listBlog, saveBlog } from '../services/blog.js'
import { toast } from '../services/toast.js'
import { blogDraft, blogPayload, isBlogVersionConflict, validateBlogDraft } from '../utils/blog.js'
import { slugFromTitle } from '../utils/slug.js'

export function useBlogAccess() { return permission => Object.hasOwn(blogPermissions, permission) && (adminPermissions.value.includes('*') || adminPermissions.value.includes(blogPermissions[permission])) }
export function useBlogList(resource, initialFilters = {}, parentId) {
  const rows = ref([]), meta = ref({ current_page: 1, last_page: 1, total: 0, per_page: 20 }), loading = ref(false), error = ref('')
  const filters = reactive({ ...initialFilters }), pageSize = ref(20)
  let generation = 0
  onScopeDispose(() => generation++)
  async function load(page = 1) {
    const current = ++generation
    loading.value = true; error.value = ''
    try {
      const result = await listBlog(toValue(resource), { page, perPage: pageSize.value, filters: { ...filters }, parentId: toValue(parentId) })
      if (current !== generation) return
      rows.value = result.data; meta.value = result.meta
    } catch (cause) { if (current === generation) error.value = cause.message }
    finally { if (current === generation) loading.value = false }
  }
  return { rows, meta, filters, pageSize, loading, error, load }
}
export function useBlogEditor(resource, id, initial) {
  const can = useBlogAccess(), record = ref(null), draft = reactive(blogDraft(toValue(resource))), baseline = ref(JSON.stringify(draft)), loading = ref(false), error = ref('')
  const pending = ref(false), errors = ref({}), conflict = ref(false), latest = ref(null), conflictLoading = ref(false), conflictError = ref('')
  const dirty = computed(() => JSON.stringify(draft) !== baseline.value)
  const editable = computed(() => can(`${toValue(resource)}.${record.value?.id || toValue(id) ? 'update' : 'store'}`))
  let generation = 0
  onScopeDispose(() => generation++)
  function accept(value) {
    record.value = value
    for (const key of Object.keys(draft)) delete draft[key]
    Object.assign(draft, blogDraft(toValue(resource), value)); baseline.value = JSON.stringify(draft)
    conflict.value = false; latest.value = null; errors.value = {}
  }
  async function load() {
    const current = ++generation
    loading.value = true; error.value = ''
    try {
      const value = toValue(initial) || (toValue(id) ? await getBlog(toValue(resource), toValue(id)) : null)
      if (current === generation) accept(value)
    } catch (cause) { if (current === generation) error.value = cause.message }
    finally { if (current === generation) loading.value = false }
  }
  async function save() {
    if (loading.value || pending.value || conflict.value || !editable.value) return null
    if (!draft.slug.trim()) draft.slug = slugFromTitle(draft.title)
    errors.value = validateBlogDraft(toValue(resource), draft)
    if (Object.keys(errors.value).length) return null
    pending.value = true
    const current = generation
    try {
      const result = await saveBlog(toValue(resource), record.value?.id || toValue(id), blogPayload(toRaw(draft), record.value?.lock_version, toValue(resource)))
      if (current !== generation) return null
      accept(result); toast.success(toValue(resource) === 'posts' ? 'پیش‌نویس مقاله ذخیره شد.' : 'تغییرات ذخیره شد.'); return result
    } catch (cause) { if (current !== generation) return null; errors.value = cause.errors || {}; conflict.value = isBlogVersionConflict(cause); if (cause.code === 'slug_taken') errors.value.slug = [cause.message]; toast.apiError(cause, 'ذخیرهٔ محتوا انجام نشد.'); return null }
    finally { pending.value = false }
  }
  async function inspectConflict() {
    if (conflictLoading.value || !can(`${toValue(resource)}.show`)) return
    const current = generation
    conflictLoading.value = true; conflictError.value = ''
    try { const value = await getBlog(toValue(resource), record.value?.id || toValue(id)); if (current === generation) latest.value = value }
    catch (cause) { if (current === generation) conflictError.value = cause.message }
    finally { if (current === generation) conflictLoading.value = false }
  }
  function resolveConflict(keepMine) {
    if (!latest.value) return
    if (!keepMine) accept(latest.value)
    else { baseline.value = JSON.stringify(blogDraft(toValue(resource), latest.value)); record.value = latest.value; latest.value = null; conflict.value = false }
  }
  watch([() => toValue(resource), () => toValue(id)], load, { immediate: true })
  return { record, draft, dirty, editable, loading, error, pending, errors, conflict, latest, conflictLoading, conflictError, load, save, accept, inspectConflict, resolveConflict }
}
