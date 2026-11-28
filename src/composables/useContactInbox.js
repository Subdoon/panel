import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { contactPermissions, deleteContactMessage, listContactMessages, readContactMessage, updateContactStatus } from '../services/contactMessages.js'
import { toast } from '../services/toast.js'
import { canAccess } from '../utils/permissions.js'
import { useAdminRegion } from './useAdminRegion.js'

export function inboxError(status, fallback) {
  if (status === 403) return 'مجوز انجام این عملیات را ندارید.'
  if (status === 404) return 'این پیام دیگر در صندوق وجود ندارد.'
  if (status === 429) return 'تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.'
  if (status >= 400 && status < 500 && status !== 422) return 'درخواست پیام پذیرفته نشد. دوباره تلاش کنید.'
  return fallback
}

export function useContactInbox() {
  const filters = reactive({ q: '', status: '', page: 1 })
  const selected = ref(null)
  const draftStatus = ref('')
  const confirming = ref(false)
  const pending = ref(false)
  const actionError = ref('')
  const can = key => canAccess(adminPermissions.value, contactPermissions[key])
  const list = useAdminRegion(signal => listContactMessages(filters, signal), () => can('list'))
  const detail = useAdminRegion(signal => readContactMessage(selected.value.id, signal), () => !!selected.value && can('show'))
  const message = computed(() => detail.state.data ?? selected.value)
  let disposed = false

  function select(row) {
    detail.reset()
    selected.value = row
    draftStatus.value = row?.status ?? ''
    confirming.value = false
    actionError.value = ''
    if (row && can('show')) loadDetail()
  }

  async function loadDetail() {
    const result = await detail.load()
    if (result && selected.value?.id === result.data.id) {
      const { title, status, updated_at } = result.data
      selected.value = { ...selected.value, title, status, updated_at }
      draftStatus.value = result.data.status
    }
  }

  async function loadList() {
    const result = await list.load()
    if (!result) return
    if (filters.page > result.meta.last_page) {
      filters.page = result.meta.last_page
      return loadList()
    }
    const previous = result.data.find(row => row.id === selected.value?.id)
    const first = window.matchMedia('(min-width: 901px)').matches ? result.data[0] : null
    select(previous ?? first ?? null)
  }

  function changeFilters(changes) {
    if (pending.value) return
    Object.assign(filters, { page: 1 }, changes)
    select(null)
    return loadList()
  }

  async function mutate(remove = false) {
    const row = message.value
    if (!row || pending.value || list.state.loading || detail.state.loading
      || !can(remove ? 'remove' : 'status') || (remove ? !confirming.value : draftStatus.value === row.status)) return
    pending.value = true
    actionError.value = ''
    try {
      if (remove) await deleteContactMessage(row.id)
      else await updateContactStatus(row.id, draftStatus.value)
      if (disposed) return
      toast.success(remove ? 'پیام حذف شد.' : 'وضعیت پیام ذخیره شد.')
      if (remove || (filters.status && filters.status !== draftStatus.value)) select(null)
      else {
        selected.value = { ...selected.value, status: draftStatus.value }
        if (detail.state.data) detail.state.data.status = draftStatus.value
      }
      await loadList()
    } catch (error) {
      if (disposed) return
      if (error.status === 404) {
        toast.alert('این پیام دیگر در صندوق وجود ندارد.')
        select(null)
        await loadList()
      } else {
        actionError.value = error.status === 422 ? 'وضعیت انتخاب‌شده پذیرفته نشد. دوباره بررسی کنید.' : inboxError(error.status, error.message)
      }
    } finally {
      pending.value = false
    }
  }

  watch(() => can('show'), allowed => { if (allowed && selected.value) loadDetail() })
  watch(() => can('remove'), allowed => { if (!allowed) confirming.value = false })
  watch(() => can('list'), allowed => { if (allowed) loadList(); else select(null) }, { immediate: true })
  onScopeDispose(() => { disposed = true })
  return {
    filters, selected, message, draftStatus, confirming, pending, actionError, can,
    list: list.state, detail: detail.state, loadList, loadDetail, changeFilters, select, mutate,
  }
}
