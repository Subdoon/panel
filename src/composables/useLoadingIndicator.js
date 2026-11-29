import { onScopeDispose, ref, watch } from 'vue'

const showDelay = 120
const minimumVisible = 300
const progressDuration = 2000
const progressTransition = 240

export function useLoadingIndicator(active) {
  const visible = ref(false)
  const progress = ref(0)
  const resetting = ref(false)
  let showTimer, progressTimer, finishTimer, hideTimer, shownAt

  function clearTimers() {
    clearTimeout(showTimer)
    clearTimeout(progressTimer)
    clearTimeout(finishTimer)
    clearTimeout(hideTimer)
  }

  function advance() {
    resetting.value = false
    const elapsed = Date.now() - shownAt
    progress.value = 12 + 82 * (1 - Math.exp(-elapsed / progressDuration))
    if (progress.value < 93.9) progressTimer = setTimeout(advance, 100)
  }

  function show() {
    resetting.value = true
    progress.value = 12
    shownAt = Date.now()
    visible.value = true
    progressTimer = setTimeout(advance, 100)
  }

  function finish() {
    resetting.value = false
    progress.value = 100
    hideTimer = setTimeout(() => { visible.value = false }, progressTransition)
  }

  watch(active, loading => {
    clearTimers()
    if (loading) {
      if (visible.value && progress.value < 100) advance()
      else if (visible.value) show()
      else showTimer = setTimeout(show, showDelay)
    } else if (visible.value) {
      finishTimer = setTimeout(finish, Math.max(0, minimumVisible - (Date.now() - shownAt)))
    }
  }, { immediate: true })

  onScopeDispose(clearTimers)
  return { visible, progress, resetting }
}
