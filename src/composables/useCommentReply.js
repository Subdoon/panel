import { computed, onScopeDispose, ref, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { commentPermissions, saveComment } from '../services/comments.js'
import { commentDraft, commentPayload } from '../utils/comments.js'
import { canAccess } from '../utils/permissions.js'
import { toast } from '../services/toast.js'

export function useCommentReply() {
  const parent = ref(null), body = ref(''), isSpoiler = ref(false), pending = ref(false), errors = ref({})
  const allowed = computed(() => canAccess(adminPermissions.value, commentPermissions.create))
  const dirty = computed(() => Boolean(body.value || isSpoiler.value))
  let revision = 0, disposed = false
  function close() {
    if (pending.value) return
    revision++; parent.value = null; body.value = ''; isSpoiler.value = false; errors.value = {}
  }
  function open(item) {
    if (!allowed.value || pending.value || parent.value) return
    revision++; parent.value = item; body.value = ''; isSpoiler.value = false; errors.value = {}
  }
  async function submit() {
    if (!parent.value || !allowed.value || pending.value) return false
    errors.value = {}
    let payload
    try {
      payload = commentPayload({ ...commentDraft(), post_id: String(parent.value.post_id), parent_id: String(parent.value.id), body: body.value, is_spoiler: isSpoiler.value })
    } catch (error) { errors.value = error.errors || { form: error.message }; return false }
    const current = revision
    pending.value = true
    try {
      await saveComment(null, payload)
      if (disposed || current !== revision || !allowed.value) return false
      pending.value = false
      close()
      toast.success('پاسخ شما ثبت شد و دیدگاه در وضعیت تأییدشده قرار گرفت.')
      return true
    } catch (error) {
      if (disposed || current !== revision || !allowed.value || error.code === 'session_ended') return false
      if (error.status === 422) errors.value = Object.keys(error.errors || {}).length ? error.errors : { form: error.message }
      else toast.apiError(error)
      return false
    } finally { if (!disposed && current === revision) pending.value = false }
  }
  watch(allowed, value => { if (!value) { pending.value = false; close() } })
  onScopeDispose(() => { disposed = true; revision++ })
  return { parent, body, isSpoiler, pending, errors, dirty, open, close, submit }
}
