import { onScopeDispose, ref, watch } from 'vue'
import { adminPermissions, ensureAdminProfile, hasFreshAdminProfile } from '../services/adminSession.js'
import { adminLoginLocation, hasRouteAccess } from '../utils/adminRouteAccess.js'

export function useAdminPageAccess(route, router) {
  const ready = ref(false)
  const profileError = ref(null)
  let generation = 0

  async function checkAccess() {
    const current = ++generation
    profileError.value = null
    const path = route.fullPath
    const meta = route.meta
    function allow() {
      if (hasRouteAccess(meta, adminPermissions.value)) ready.value = true
      else router.replace({ name: 'access-denied' })
    }

    if (hasFreshAdminProfile()) {
      ready.value = false
      allow()
      return
    }

    ready.value = false
    try {
      await ensureAdminProfile()
      if (current === generation) allow()
    } catch (error) {
      if (current !== generation) return
      if (route.name === 'admin-profile' && error.status !== 401) profileError.value = error
      else router.replace(adminLoginLocation(path, error))
    }
  }
  watch(() => route.path, checkAccess, { immediate: true, flush: 'sync' })

  watch(adminPermissions, permissions => {
    if (ready.value && !hasRouteAccess(route.meta, permissions)) {
      ready.value = false
      router.replace({ name: 'access-denied' })
    }
  })
  onScopeDispose(() => { generation++ })
  return { ready, profileError, retry: checkAccess }
}
