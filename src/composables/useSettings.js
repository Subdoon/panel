import { computed, onScopeDispose, reactive, watch } from 'vue'
import { settingByKey, settingFields, settingPermissions } from '../config/settings.js'
import { adminPermissions, adminProfile, currentAdminToken } from '../services/adminSession.js'
import { readSetting, saveSetting } from '../services/settings.js'
import { toast } from '../services/toast.js'
import { canAccess } from '../utils/permissions.js'
import { emptyInput, settingDirty, settingPayload } from '../utils/settings.js'

function stateFor(field, unread) {
  const initial = emptyInput(field)
  return { initial, input: initial, wordDraft: '', resource: null, ready: unread, unread, missing: false,
    loading: false, pending: false, loadError: '', status: 0, error: '' }
}

export function useSettings(visibleFields) {
  const canRead = computed(() => canAccess(adminPermissions.value, settingPermissions.read))
  const canEdit = computed(() => canAccess(adminPermissions.value, settingPermissions.update))
  const states = reactive({})
  const requests = new Map()
  const dirtyCount = computed(() => Object.values(states).filter(settingDirty).length)
  const dirty = computed(() => dirtyCount.value > 0)
  const busy = computed(() => Object.values(states).some(state => state.pending))
  const loading = computed(() => visibleFields.value.some(field => states[field.key]?.loading))

  function apply(state, field, item) {
    const input = item ? item.value : emptyInput(field)
    Object.assign(state, { input, initial: input, wordDraft: '', resource: item, ready: true, missing: !item, unread: false, error: '', loadError: '' })
  }

  function current(key, request) {
    return requests.get(key) === request && !request.signal.aborted
  }
  function finish(key, request) {
    if (!current(key, request)) return
    requests.delete(key)
    states[key].loading = false
    states[key].pending = false
  }
  async function load(key, force = false) {
    const state = states[key]
    if (!canRead.value || requests.has(key) || settingDirty(state) || (state.ready && !force)) return
    const request = new AbortController()
    requests.set(key, request)
    Object.assign(state, { loading: true, loadError: '', status: 0 })
    try {
      const item = await readSetting(key, request.signal)
      if (current(key, request)) apply(state, settingByKey[key], item)
    } catch (error) {
      if (!current(key, request)) return
      if (error.status === 404) apply(state, settingByKey[key], null)
      else Object.assign(state, { ready: false, status: error.status, loadError: error.message })
    } finally {
      finish(key, request)
    }
  }
  function loadVisible(force = false) {
    return Promise.all(visibleFields.value.map(field => load(field.key, force)))
  }
  function edit(key, value, wordDraft = states[key].wordDraft) {
    const state = states[key]
    if (canEdit.value && state.ready && !requests.has(key)) {
      state.input = value
      state.wordDraft = wordDraft
      state.error = ''
    }
  }
  function addWord(key) {
    const state = states[key]
    if (!canEdit.value || !state.ready || requests.has(key)) return
    const word = state.wordDraft.trim()
    if (!word) return
    try {
      const { value } = settingPayload(settingByKey[key], [...state.input, word])
      edit(key, value, '')
    } catch (error) { state.error = error.message }
  }
  function reset(key) { edit(key, states[key].initial, '') }
  async function save(key) {
    const state = states[key]
    if (!canEdit.value || !state.ready || requests.has(key) || (!state.unread && !state.missing && !settingDirty(state))) return
    if (state.wordDraft.trim()) {
      addWord(key)
      if (state.error) return
    }
    let body
    try { body = settingPayload(settingByKey[key], state.input) } catch (error) { state.error = error.message; return }
    const request = new AbortController()
    requests.set(key, request)
    Object.assign(state, { pending: true, error: '' })
    try {
      const item = await saveSetting(key, body, request.signal)
      if (!current(key, request)) return
      apply(state, settingByKey[key], item)
      toast.success(`«${settingByKey[key].title}» ذخیره شد.`)
    } catch (error) {
      if (!current(key, request)) return
      if (error.status === 422) state.error = Object.values(error.errors || {}).flat().join(' ') || 'مقدار واردشده را بررسی کنید.'
      else state.error = error.message
    } finally {
      finish(key, request)
    }
  }

  function cancelRequests() {
    for (const request of requests.values()) request.abort()
    requests.clear()
  }
  // Profile refreshes retain drafts. Account or access changes discard the old account's state.
  watch([() => adminProfile.value && currentAdminToken(), canRead, canEdit], () => {
    cancelRequests()
    for (const field of settingFields) states[field.key] = stateFor(field, !canRead.value && canEdit.value)
    loadVisible()
  }, { immediate: true })
  watch(visibleFields, () => loadVisible())
  onScopeDispose(cancelRequests)
  return { states, canRead, canEdit, dirtyCount, dirty, busy, loading, load, refresh: () => loadVisible(true), edit, addWord, reset, save }
}
