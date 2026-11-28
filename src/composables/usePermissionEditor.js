import { computed, onScopeDispose, ref, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { directoryPermissions, updatePermissionDescription } from '../services/permissions.js'
import { permissionDescriptionPayload } from '../utils/permissionDirectory.js'
import { canAccess } from '../utils/permissions.js'
import { toast } from '../services/toast.js'

export function usePermissionEditor(props, emit) {
  const draft = ref(''), baseline = ref(''), pending = ref(false), errors = ref({}), discardOpen = ref(false)
  const canSave = computed(() => canAccess(adminPermissions.value, directoryPermissions.update))
  const dirty = computed(() => props.open && draft.value !== baseline.value)
  let disposed = false, revision = 0
  watch([() => props.open, () => props.permission], ([open]) => {
    revision++
    if (!open) return
    draft.value = props.permission?.description ?? ''; baseline.value = draft.value
    errors.value = {}; discardOpen.value = false
  }, { immediate: true })
  function close() { if (pending.value) return; if (dirty.value) discardOpen.value = true; else emit('close') }
  function discard() { discardOpen.value = false; baseline.value = draft.value; emit('close') }
  async function save() {
    if (pending.value || !props.open || !props.permission || !canSave.value) return false
    errors.value = {}
    let body
    try { body = permissionDescriptionPayload(draft.value) } catch (error) { errors.value = error.errors; return false }
    if (!dirty.value) { emit('close'); return true }
    const current = revision
    pending.value = true
    try {
      const result = await updatePermissionDescription(props.permission.id, body)
      if (disposed || current !== revision || !canSave.value) return false
      baseline.value = draft.value
      toast.success('توضیح دسترسی ذخیره شد.')
      emit('saved', result.data); emit('close')
      return true
    } catch (error) {
      if (disposed || current !== revision) return false
      if (error.status === 422 && error.errors?.description) errors.value = error.errors
      else toast.apiError(error)
      return false
    } finally { pending.value = false }
  }
  onScopeDispose(() => { disposed = true; revision++ })
  return { draft, pending, errors, discardOpen, canSave, dirty, close, discard, save }
}
