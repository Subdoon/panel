import { computed, onScopeDispose, ref, watch } from 'vue'
import { adminDraft, adminPayload } from '../utils/admins.js'
import { mutateAdmin } from '../services/admins.js'
import { toast } from '../services/toast.js'
import { adminProfile, clearAdminSession } from '../services/adminSession.js'
import { canManageAdmin, canManageTarget, refreshManagedSelf } from './useAdmins.js'
export function useAdminEditor(props, emit) {
  const draft = ref(adminDraft()), baseline = ref(''), errors = ref({}), pending = ref(false)
  const dirty = computed(() => props.open && JSON.stringify(draft.value) !== baseline.value)
  const allowed = computed(() => canManageAdmin(props.mode === 'edit' ? 'update' : props.mode) && (props.mode === 'create' || canManageTarget(props.admin)))
  let disposed = false
  watch(() => props.open, open => {
    if (!open) { draft.value.password = ''; draft.value.password_confirmation = ''; return }
    draft.value = adminDraft(props.admin); baseline.value = JSON.stringify(draft.value); errors.value = {}
  }, { immediate: true })
  async function save() {
    if (!props.open || pending.value || !allowed.value) return
    errors.value = {}; let body
    try { body = adminPayload(draft.value, props.mode, props.admin) } catch (error) { errors.value = error.errors || {}; return }
    if (!Object.keys(body).length) { emit('close'); return }
    pending.value = true
    try {
      const result = await mutateAdmin(props.admin?.id ?? null, props.mode === 'edit' ? 'update' : props.mode, body)
      if (disposed) return
      baseline.value = JSON.stringify(draft.value)
      draft.value.password = ''; draft.value.password_confirmation = ''
      toast.success(props.mode === 'create' ? 'مدیر جدید ایجاد شد.' : props.mode === 'password' ? 'رمز عبور مدیر تغییر کرد.' : 'اطلاعات مدیر به‌روز شد.')
      emit('close'); emit('saved')
      if (props.mode === 'password' && String(result.data.id) === String(adminProfile.value?.id)) {
        clearAdminSession()
        return
      }
      try { await refreshManagedSelf(result.data) } catch (error) { if (!disposed) toast.apiError(error) }
    } catch (error) {
      if (!disposed) { if (error.status === 422 && Object.keys(error.errors || {}).length) errors.value = error.errors; else toast.apiError(error) }
    } finally { pending.value = false }
  }
  onScopeDispose(() => { disposed = true; draft.value.password = ''; draft.value.password_confirmation = '' })
  return { draft, dirty, errors, pending, allowed, save }
}
