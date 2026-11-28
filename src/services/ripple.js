const RIPPLE_SELECTOR = 'button, [role="button"], a.base-button'

function findRippleTarget(event) {
  const target = event.target instanceof Element
    ? event.target.closest(RIPPLE_SELECTOR)
    : null

  if (!target || target.matches(':disabled, [aria-disabled="true"]')) return null

  return target
}

function createRipple(target, clientX, clientY) {
  const bounds = target.getBoundingClientRect()
  const x = clientX - bounds.left
  const y = clientY - bounds.top
  const radius = Math.hypot(
    Math.max(x, bounds.width - x),
    Math.max(y, bounds.height - y),
  )
  const ripple = document.createElement('span')

  // Vue may replace a button's classes while reacting to the same click.
  // An unmanaged attribute keeps the ripple positioned inside its target.
  target.setAttribute('data-ripple-surface', '')
  ripple.className = 'ui-ripple'
  ripple.setAttribute('aria-hidden', 'true')
  ripple.style.width = `${radius * 2}px`
  ripple.style.height = `${radius * 2}px`
  ripple.style.left = `${x - radius}px`
  ripple.style.top = `${y - radius}px`
  target.append(ripple)

  const removeRipple = () => ripple.remove()
  ripple.addEventListener('animationend', removeRipple, { once: true })
  window.setTimeout(removeRipple, 650)
}

function handlePointerDown(event) {
  if (event.button !== 0) return

  const target = findRippleTarget(event)
  if (!target) return

  createRipple(target, event.clientX, event.clientY)
}

function handleKeyboardClick(event) {
  if (event.detail !== 0 || !event.isTrusted) return

  const target = findRippleTarget(event)
  if (!target) return

  const bounds = target.getBoundingClientRect()
  createRipple(target, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)
}

export function installRippleEffect() {
  document.addEventListener('pointerdown', handlePointerDown)
  document.addEventListener('click', handleKeyboardClick)
}
