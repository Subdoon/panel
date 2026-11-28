const closingDialogs = new WeakMap()
const openingFrames = new WeakMap()
const gestureDialogs = new WeakSet()
const activeGestures = new WeakMap()
const suppressedSheetClicks = new WeakSet()
const sheetHeaderSelector = '.dialog-frame-header, .sheet-drag-handle, .role-dialog-header, .profile-dialog-header, .permission-dialog-header, .listing-filter-header, .details-dialog-content > .card-heading'
const sheetBreakpoint = '(max-width: 640px)'

function resetSheetGesture(dialog) {
  activeGestures.delete(dialog)
  dialog.classList.remove('is-dragging')
  dialog.style.removeProperty('--sheet-drag-y')
}

function enableSheetGesture(dialog) {
  if (gestureDialogs.has(dialog) || dialog.classList.contains('mobile-drawer')) return
  gestureDialogs.add(dialog)

  dialog.addEventListener('click', (event) => {
    if (!suppressedSheetClicks.has(dialog)) return
    suppressedSheetClicks.delete(dialog)
    event.preventDefault()
    event.stopImmediatePropagation()
  }, true)

  dialog.addEventListener('pointerdown', (event) => {
    const breakpoint = dialog.classList.contains('dtp-dialog') ? '(max-width: 1024px)' : sheetBreakpoint
    if (!event.isPrimary || event.button !== 0 || !window.matchMedia(breakpoint).matches
      || !dialog.open || dialog.classList.contains('is-closing')) return

    const target = event.target
    const header = target.closest(sheetHeaderSelector)
    const bounds = dialog.getBoundingClientRect()
    const grip = target === dialog && event.clientY >= bounds.top && event.clientY <= bounds.top + 42
      && event.clientX >= bounds.left && event.clientX <= bounds.right
    if (!header && !grip) return
    if (target.closest('button, a, input, select, textarea, [role="button"], [contenteditable="true"]')) return
    if (dialog.querySelector('header button:disabled, footer button:first-child:disabled')) return

    suppressedSheetClicks.delete(dialog)
    activeGestures.set(dialog, { pointerId: event.pointerId, startY: event.clientY, startTime: event.timeStamp })
    dialog.setPointerCapture(event.pointerId)
    dialog.classList.add('is-dragging')
    event.preventDefault()
  })

  dialog.addEventListener('pointermove', (event) => {
    const gesture = activeGestures.get(dialog)
    if (!gesture || gesture.pointerId !== event.pointerId) return
    dialog.style.setProperty('--sheet-drag-y', `${Math.max(0, event.clientY - gesture.startY)}px`)
  })

  function finishGesture(event) {
    const gesture = activeGestures.get(dialog)
    if (!gesture || gesture.pointerId !== event.pointerId) return
    const distance = Math.max(0, event.clientY - gesture.startY)
    const duration = Math.max(1, event.timeStamp - gesture.startTime)
    if (dialog.hasPointerCapture(event.pointerId)) dialog.releasePointerCapture(event.pointerId)
    activeGestures.delete(dialog)
    dialog.classList.remove('is-dragging')
    if (event.type === 'pointerup' && distance > 8) {
      suppressedSheetClicks.add(dialog)
      window.setTimeout(() => suppressedSheetClicks.delete(dialog), 0)
    }
    if (event.type === 'pointerup' && (distance > 90 || (distance > 50 && distance / duration > 0.6))) {
      if (dialog.dispatchEvent(new Event('sheet-dismiss', { cancelable: true }))) closeAnimatedDialog(dialog)
      else resetSheetGesture(dialog)
    } else {
      dialog.style.removeProperty('--sheet-drag-y')
    }
  }

  dialog.addEventListener('pointerup', finishGesture)
  dialog.addEventListener('pointercancel', finishGesture)
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function cancelOpening(dialog) {
  const frame = openingFrames.get(dialog)
  if (frame !== undefined) window.cancelAnimationFrame(frame)
  openingFrames.delete(dialog)
}

function transitionDuration(dialog) {
  const style = window.getComputedStyle(dialog)
  const milliseconds = value => parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000)
  const durations = style.transitionDuration.split(',').map(milliseconds)
  const delays = style.transitionDelay.split(',').map(milliseconds)
  return Math.max(0, ...durations.map((duration, index) => duration + delays[index % delays.length]))
}

export function showAnimatedDialog(dialog) {
  if (!dialog) return

  cancelOpening(dialog)
  const closingState = closingDialogs.get(dialog)
  if (closingState) {
    window.clearTimeout(closingState.timer)
    closingDialogs.delete(dialog)
    closingState.resolve(false)
  }

  resetSheetGesture(dialog)
  enableSheetGesture(dialog)
  dialog.classList.add('dialog-motion')
  dialog.classList.remove('is-closing')
  if (!dialog.open) {
    dialog.classList.remove('is-visible')
    dialog.showModal()
  }

  if (prefersReducedMotion()) {
    dialog.classList.add('is-visible')
    return
  }

  // Paint the initial position before starting the transition from display:none.
  openingFrames.set(dialog, window.requestAnimationFrame(() => {
    openingFrames.set(dialog, window.requestAnimationFrame(() => {
      openingFrames.delete(dialog)
      if (dialog.open && !dialog.classList.contains('is-closing')) dialog.classList.add('is-visible')
    }))
  }))
}

export function closeAnimatedDialog(dialog, returnValue = '') {
  if (!dialog?.open) return Promise.resolve(false)

  const activeClose = closingDialogs.get(dialog)
  if (activeClose) return activeClose.promise
  cancelOpening(dialog)

  let resolveClose
  const promise = new Promise((resolve) => {
    resolveClose = resolve
  })
  const state = {
    promise,
    resolve: resolveClose,
    timer: null,
  }

  const finishClose = () => {
    if (closingDialogs.get(dialog) !== state) return

    closingDialogs.delete(dialog)
    if (dialog.open) dialog.close(returnValue)
    dialog.classList.remove('is-visible', 'is-closing')
    resolveClose(true)
  }

  closingDialogs.set(dialog, state)
  resetSheetGesture(dialog)
  dialog.classList.remove('is-visible')
  dialog.classList.add('is-closing')

  if (prefersReducedMotion()) {
    finishClose()
  } else {
    const duration = transitionDuration(dialog)
    state.timer = window.setTimeout(finishClose, duration > 0 ? duration + 34 : 0)
  }

  return promise
}
