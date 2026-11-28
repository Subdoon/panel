import { onScopeDispose, ref, watch } from 'vue'
import { deleteComment, updateCommentStatus } from '../services/comments.js'
import { commentStatusLocked } from '../utils/comments.js'
import { toast } from '../services/toast.js'

export function useCommentModeration(allowed, changed, canAct = () => true) {
  const target = ref(null), pending = ref(false)
  let disposed = false
  function requestAction(item, action) {
    if (!['delete', 'pending', 'approved', 'rejected'].includes(action) || pending.value || !canAct()
      || !allowed(action === 'delete' ? 'delete' : 'status') || action === item.status
      || action !== 'delete' && commentStatusLocked(item) && action !== 'approved') return
    target.value = { item, action, error: '' }
  }
  function cancel() { if (!pending.value) target.value = null }
  async function confirm() {
    if (!target.value || pending.value || !canAct()) return false
    const { item, action } = target.value, permission = action === 'delete' ? 'delete' : 'status'
    if (!allowed(permission)) return false
    const active = target.value
    active.error = ''
    pending.value = true
    try {
      if (action === 'delete') await deleteComment(item.id)
      else await updateCommentStatus(item.id, action)
      if (disposed || target.value !== active || !allowed(permission) || !canAct()) return false
      target.value = null
      toast.success(action === 'delete' ? 'کامنت و پاسخ‌های زیرمجموعه حذف شدند.' : 'وضعیت کامنت تغییر کرد.')
      pending.value = false
      await changed(action, item)
      return true
    } catch (error) {
      if (!disposed && target.value === active && error.code !== 'session_ended') {
        if (error.status === 422) active.error = Object.values(error.errors || {}).flat().join(' ') || error.message
        else toast.apiError(error)
      }
      return false
    }
    finally { if (!disposed) pending.value = false }
  }
  watch(() => target.value && allowed(target.value.action === 'delete' ? 'delete' : 'status') && canAct(), value => { if (!value) target.value = null })
  onScopeDispose(() => { disposed = true })
  return { target, pending, requestAction, cancel, confirm }
}
