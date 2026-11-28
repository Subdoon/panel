import { onMounted, onScopeDispose, ref } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { hasAdminSession } from '../services/adminSession.js'

export function useDraftGuard(dirty, pending) {
  const leaveOpen = ref(false)
  let resolveLeave
  function resolve(allowed) { leaveOpen.value = false; resolveLeave?.(allowed); resolveLeave = null }
  function guard() {
    if (!hasAdminSession()) return true
    if (pending.value) return false
    if (!dirty.value) return true
    if (resolveLeave) return false
    leaveOpen.value = true
    return new Promise(resolve => { resolveLeave = resolve })
  }
  function beforeUnload(event) { if (dirty.value || pending.value) { event.preventDefault(); event.returnValue = '' } }
  onBeforeRouteLeave(guard)
  onBeforeRouteUpdate((to, from) => to.path === from.path ? true : guard())
  onMounted(() => window.addEventListener('beforeunload', beforeUnload))
  onScopeDispose(() => { resolve(false); window.removeEventListener('beforeunload', beforeUnload) })
  return { leaveOpen, resolveLeave: resolve }
}
