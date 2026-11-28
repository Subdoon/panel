import { computed, onScopeDispose, ref, watch } from 'vue'
import { keyPermissions } from '../config/subSource.js'
import { adminPermissions, currentAdminToken } from '../services/adminSession.js'
import { keyPayload, listKeys, removeKey, saveKey } from '../services/subSource.js'
import { toast } from '../services/toast.js'
import { canAccess } from '../utils/permissions.js'
import { useAdminRegion } from './useAdminRegion.js'

const operations = { create: 'create', edit: 'update', rotate: 'update', remove: 'remove' }
const success = {
  create: 'کلید ثبت شد.', edit: 'تغییرات کلید ذخیره شد.', rotate: 'کلید تعویض شد.', remove: 'کلید حذف شد.',
}

export function useSubSourceKeys() {
  const can = operation => canAccess(adminPermissions.value, keyPermissions[operation])
  const page = ref(1)
  const list = useAdminRegion(signal => listKeys(page.value, signal), () => can('list'))
  async function reload() {
    const result = await list.load()
    if (result && result.meta.current_page > result.meta.last_page) page.value = result.meta.last_page
  }
  watch([page, () => can('list')], reload, { immediate: true })

  const action = ref(null), draft = ref({}), errors = ref({}), message = ref(''), pending = ref(false)
  let submission
  function clear() {
    submission?.abort()
    submission = null
    action.value = null
    draft.value = {}
    errors.value = {}
    message.value = ''
    pending.value = false
  }
  function allowed(mode) { return can(operations[mode]) && (mode === 'create' || can('list')) }
  function open(mode, row = null) {
    if (action.value || !allowed(mode)) return
    draft.value = { label: row?.label ?? '', enabled: row?.enabled ?? true, secret: '' }
    action.value = { mode, row }
  }
  function close() { if (!pending.value) clear() }
  const dirty = computed(() => {
    if (!action.value) return false
    const { row } = action.value
    return Boolean(draft.value.secret || draft.value.label !== (row?.label ?? '') || draft.value.enabled !== (row?.enabled ?? true))
  })
  async function submit() {
    if (pending.value || !action.value) return
    const { mode, row } = action.value
    if (!allowed(mode)) return
    errors.value = {}
    message.value = ''
    const current = new AbortController(), token = currentAdminToken()
    submission = current
    pending.value = true
    try {
      if (mode === 'remove') await removeKey(row.id, current.signal)
      else await saveKey(row?.id, keyPayload(mode, draft.value, row), current.signal)
      if (submission !== current || currentAdminToken() !== token) return
      clear()
      toast.success(success[mode])
      await reload()
    } catch (error) {
      if (submission !== current || currentAdminToken() !== token) return
      errors.value = error.errors ?? {}
      if (!Object.keys(errors.value).length) message.value = error.message
    } finally {
      if (submission === current) { submission = null; pending.value = false }
    }
  }
  watch(() => action.value && allowed(action.value.mode), ok => { if (ok === false) clear() }, { flush: 'sync' })
  onScopeDispose(clear)
  return { state: list.state, can, page, reload, action, draft, errors, message, pending, dirty, open, close, submit }
}
