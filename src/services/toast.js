import { readonly, ref } from 'vue'

const DEFAULT_DURATION = 5000
const MAX_VISIBLE_TOASTS = 5
const VALID_TYPES = new Set(['info', 'success', 'failed', 'alert'])

const toastItems = ref([])
const timers = new Map()
let toastSequence = 0

function getNow() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

function findToast(id) {
  return toastItems.value.find((item) => item.id === id)
}

function clearToastTimer(id) {
  const timer = timers.get(id)

  if (timer !== undefined && typeof window !== 'undefined') {
    window.clearTimeout(timer)
  }

  timers.delete(id)
}

function scheduleToast(item) {
  clearToastTimer(item.id)

  if (!item.duration || typeof window === 'undefined') {
    return
  }

  if (item.remaining <= 0) {
    dismissToast(item.id)
    return
  }

  item.startedAt = getNow()
  item.paused = false
  item.animationKey += 1

  timers.set(
    item.id,
    window.setTimeout(() => dismissToast(item.id), item.remaining),
  )
}

function normalizeDuration(duration) {
  if (duration === 0) {
    return 0
  }

  const parsedDuration = Number(duration)
  return Number.isFinite(parsedDuration) ? Math.max(1000, parsedDuration) : DEFAULT_DURATION
}

function normalizeAction(action) {
  if (!action || typeof action.label !== 'string') {
    return null
  }

  const onClick = action.onClick || action.handler

  if (typeof onClick !== 'function') {
    return null
  }

  return {
    label: action.label,
    onClick,
    dismiss: action.dismiss !== false,
  }
}

export function dismissToast(id) {
  clearToastTimer(id)
  toastItems.value = toastItems.value.filter((item) => item.id !== id)
}

export function pauseToast(id) {
  const item = findToast(id)

  if (!item || item.paused || !item.duration) {
    return
  }

  item.remaining = Math.max(0, item.remaining - (getNow() - item.startedAt))
  item.paused = true
  item.animationKey += 1
  clearToastTimer(id)
}

export function resumeToast(id) {
  const item = findToast(id)

  if (!item || !item.paused || !item.duration) {
    return
  }

  scheduleToast(item)
}

export async function runToastAction(id) {
  const item = findToast(id)

  if (!item?.action || item.actionPending) {
    return
  }

  item.actionPending = true
  pauseToast(id)

  try {
    await item.action.onClick()
  } catch (error) {
    console.error('Toast action failed:', error)
  } finally {
    if (item.action.dismiss) {
      dismissToast(id)
    } else {
      item.actionPending = false
      resumeToast(id)
    }
  }
}

export function showToast(messageOrOptions, options = {}) {
  const config =
    typeof messageOrOptions === 'string'
      ? { ...options, message: messageOrOptions }
      : { ...(messageOrOptions || {}) }
  const duration = normalizeDuration(config.duration)
  const id = `toast-${Date.now()}-${++toastSequence}`
  const item = {
    id,
    type: VALID_TYPES.has(config.type) ? config.type : 'info',
    title: config.title || '',
    message: String(config.message || ''),
    duration,
    remaining: duration,
    startedAt: 0,
    paused: false,
    animationKey: 0,
    action: normalizeAction(config.action),
    actionPending: false,
  }

  if (!item.message) {
    return null
  }

  while (toastItems.value.length >= MAX_VISIBLE_TOASTS) {
    dismissToast(toastItems.value[0].id)
  }

  toastItems.value.push(item)
  scheduleToast(item)

  return id
}

function showTypedToast(type, message, options = {}) {
  return showToast({ ...options, type, message })
}

export const toast = Object.freeze({
  show: showToast,
  info: (message, options) => showTypedToast('info', message, options),
  success: (message, options) => showTypedToast('success', message, options),
  failed: (message, options) => showTypedToast('failed', message, options),
  alert: (message, options) => showTypedToast('alert', message, options),
  apiError: (error, fallback = 'درخواست انجام نشد. دوباره تلاش کنید.') => showTypedToast(
    error?.status === 409 ? 'alert' : 'failed',
    error instanceof Error && error.message ? error.message : fallback,
  ),
  dismiss: dismissToast,
})

export function useToastManager() {
  return {
    toasts: readonly(toastItems),
    dismissToast,
    pauseToast,
    resumeToast,
    runToastAction,
  }
}
