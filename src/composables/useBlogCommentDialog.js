import { computed, onScopeDispose, ref } from 'vue'
import { getBlog, listBlog, moderateBlogComment, replyBlogComment } from '../services/blog.js'
import { toast } from '../services/toast.js'
import { blogCommentStatuses, isBlogVersionConflict } from '../utils/blog.js'
import { useBlogAccess } from './useBlog.js'
import { useAdminRegion } from './useAdminRegion.js'

export function useBlogCommentDialog(comment, initialAction = 'details', initialStatus = '') {
  const can = useBlogAccess(), subject = ref(comment), mode = ref(initialAction)
  const status = ref(initialStatus || comment.status), reason = ref(comment.rejection_reason || ''), body = ref('')
  const baseline = ref({ status: status.value, reason: reason.value })
  const pending = ref(false), errors = ref({}), conflict = ref(false), latest = ref(null)
  const conflictLoading = ref(false), conflictError = ref(''), historyPage = ref(1)
  const dirty = computed(() => Boolean(body.value || status.value !== baseline.value.status || reason.value !== baseline.value.reason))
  const detail = useAdminRegion(async () => ({ data: await getBlog('comments', comment.id) }), () => can('comments.show'))
  const history = useAdminRegion(() => listBlog('history', { parentId: comment.id, page: historyPage.value }), () => can('comments.history'))
  const blocked = computed(() => pending.value || detail.state.loading || Boolean(detail.state.error) || conflict.value)
  let disposed = false, replyKey = '', replyText = ''
  onScopeDispose(() => { disposed = true })
  async function loadSubject() {
    const result = await detail.load()
    if (!result || disposed) return
    subject.value = result.data
    status.value = initialStatus || result.data.status; reason.value = result.data.rejection_reason || ''
    baseline.value = { status: status.value, reason: reason.value }
  }
  async function loadHistory(page = 1) {
    historyPage.value = page
    return history.load()
  }
  function selectMode(value) {
    if (pending.value) return
    mode.value = value
    if (value === 'details' && can('comments.history') && !history.state.data && !history.state.loading) loadHistory()
  }
  async function inspect() {
    if (!can('comments.show') || conflictLoading.value || pending.value) return
    conflictLoading.value = true; conflictError.value = ''
    try { const value = await getBlog('comments', comment.id); if (!disposed) latest.value = value }
    catch (cause) { if (!disposed) conflictError.value = cause.message }
    finally { if (!disposed) conflictLoading.value = false }
  }
  function resolve(keepMine) {
    if (!latest.value || pending.value) return
    subject.value = latest.value
    if (!keepMine) { status.value = latest.value.status; reason.value = latest.value.rejection_reason || '' }
    baseline.value = { status: latest.value.status, reason: latest.value.rejection_reason || '' }
    latest.value = null; conflict.value = false; errors.value = {}
  }
  async function submit() {
    const action = mode.value
    if (blocked.value || !['reply', 'moderate'].includes(action) || !can(`comments.${action}`)) return false
    errors.value = {}
    if (action === 'reply') {
      if (subject.value.depth >= 3) return false
      if (!body.value.trim() || [...body.value].length > 5000) errors.value.body = ['متن پاسخ باید بین ۱ تا ۵۰۰۰ نویسه باشد.']
    } else {
      if (!blogCommentStatuses.some(item => item.value === status.value)) errors.value.status = ['وضعیت دیدگاه را انتخاب کنید.']
      if (['rejected', 'spam'].includes(status.value) && [...reason.value].length > 2000) errors.value.rejection_reason = ['دلیل بررسی باید حداکثر ۲۰۰۰ نویسه باشد.']
    }
    if (Object.keys(errors.value).length) return false
    pending.value = true
    try {
      if (action === 'reply') {
        if (!replyKey || replyText !== body.value) { replyKey = crypto.randomUUID(); replyText = body.value }
        await replyBlogComment(subject.value.id, { body: body.value, idempotency_key: replyKey })
      } else {
        await moderateBlogComment(subject.value.id, { lock_version: subject.value.lock_version, status: status.value, rejection_reason: ['rejected', 'spam'].includes(status.value) ? reason.value || null : null })
      }
      if (disposed) return false
      body.value = ''; baseline.value = { status: status.value, reason: reason.value }
      toast.success(action === 'reply' ? 'پاسخ رسمی ثبت و دیدگاه تأیید شد.' : 'نتیجهٔ بررسی دیدگاه ثبت شد.')
      return true
    } catch (cause) {
      if (disposed) return false
      errors.value = cause.errors || {}; conflict.value = isBlogVersionConflict(cause)
      toast.apiError(cause, action === 'reply' ? 'پاسخ ثبت نشد.' : 'بررسی دیدگاه ثبت نشد.')
      return false
    } finally { if (!disposed) pending.value = false }
  }
  if (can('comments.show')) loadSubject()
  if (initialAction === 'details' && can('comments.history')) loadHistory()
  return { can, subject, mode, status, reason, body, pending, errors, dirty, blocked, detail: detail.state, history: history.state, conflict, latest, conflictLoading, conflictError, selectMode, loadSubject, loadHistory, inspect, resolve, submit }
}
