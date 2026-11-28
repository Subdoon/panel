import { shallowReadonly, shallowReactive } from 'vue'

const TOOLTIP_ID = 'app-tooltip'
const elementRecords = new WeakMap()
let showTimer = null
let hideTimer = null
let touchTimer = null

const state = shallowReactive({
  id: TOOLTIP_ID,
  visible: false,
  text: '',
  placement: 'top',
  target: null,
})

function normalizeOptions(value) {
  if (typeof value === 'string') return { text: value, placement: 'top', delay: 260 }

  return {
    text: value?.text || '',
    placement: ['top', 'bottom', 'left', 'right'].includes(value?.placement) ? value.placement : 'top',
    delay: Number.isFinite(value?.delay) ? Math.max(0, value.delay) : 260,
  }
}

function clearTimers() {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
  clearTimeout(touchTimer)
}

function addDescription(target) {
  const ids = new Set((target.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean))
  ids.add(TOOLTIP_ID)
  target.setAttribute('aria-describedby', [...ids].join(' '))
}

function removeDescription(target) {
  if (!target) return
  const ids = (target.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== TOOLTIP_ID)

  if (ids.length) target.setAttribute('aria-describedby', ids.join(' '))
  else target.removeAttribute('aria-describedby')
}

function openNow(target, options) {
  if (!target?.isConnected || !options.text) return
  if (state.target && state.target !== target) removeDescription(state.target)

  state.target = target
  state.text = options.text
  state.placement = options.placement
  state.visible = true
  addDescription(target)
}

function closeNow(target) {
  if (target && state.target !== target) return
  removeDescription(state.target)
  state.visible = false
  state.target = null
}

export const tooltipService = {
  state: shallowReadonly(state),
  show(target, options, immediate = false) {
    clearTimers()
    const normalized = normalizeOptions(options)
    if (!normalized.text) return

    if (immediate) openNow(target, normalized)
    else showTimer = setTimeout(() => openNow(target, normalized), normalized.delay)
  },
  hide(target, immediate = false) {
    clearTimers()
    if (immediate) closeNow(target)
    else hideTimer = setTimeout(() => closeNow(target), 100)
  },
  toggleTouch(target, options) {
    clearTimers()
    if (state.visible && state.target === target) {
      closeNow(target)
      return
    }

    openNow(target, normalizeOptions(options))
    touchTimer = setTimeout(() => closeNow(target), 2200)
  },
  update(target, options) {
    if (state.visible && state.target === target) {
      const normalized = normalizeOptions(options)
      state.text = normalized.text
      state.placement = normalized.placement
    }
  },
}

export const tooltipDirective = {
  mounted(element, binding) {
    const record = {
      options: normalizeOptions(binding.value),
      onPointerEnter(event) {
        if (event.pointerType !== 'touch') tooltipService.show(element, record.options)
      },
      onPointerLeave(event) {
        if (event.pointerType !== 'touch') tooltipService.hide(element)
      },
      onFocus() {
        tooltipService.show(element, record.options, true)
      },
      onBlur() {
        tooltipService.hide(element, true)
      },
      onPointerDown(event) {
        if (event.pointerType === 'touch') tooltipService.toggleTouch(element, record.options)
      },
      onKeyDown(event) {
        if (event.key === 'Escape') tooltipService.hide(element, true)
      },
    }

    element.addEventListener('pointerenter', record.onPointerEnter)
    element.addEventListener('pointerleave', record.onPointerLeave)
    element.addEventListener('focus', record.onFocus)
    element.addEventListener('blur', record.onBlur)
    element.addEventListener('pointerdown', record.onPointerDown)
    element.addEventListener('keydown', record.onKeyDown)
    elementRecords.set(element, record)
  },
  updated(element, binding) {
    const record = elementRecords.get(element)
    if (!record) return
    record.options = normalizeOptions(binding.value)
    tooltipService.update(element, record.options)
  },
  beforeUnmount(element) {
    const record = elementRecords.get(element)
    if (!record) return

    tooltipService.hide(element, true)
    element.removeEventListener('pointerenter', record.onPointerEnter)
    element.removeEventListener('pointerleave', record.onPointerLeave)
    element.removeEventListener('focus', record.onFocus)
    element.removeEventListener('blur', record.onBlur)
    element.removeEventListener('pointerdown', record.onPointerDown)
    element.removeEventListener('keydown', record.onKeyDown)
    elementRecords.delete(element)
  },
}
