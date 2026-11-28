import { computed, ref, watch } from 'vue'
import { useAdminRegion } from './useAdminRegion.js'
import { adminPermissions, adminProfile } from '../services/adminSession.js'
import { dashboardEndpoints, readDashboard } from '../services/dashboard.js'
import { canAccess } from '../utils/permissions.js'

export function useDashboard() {
  const period = ref('30d')
  const language = ref('')
  const pages = { topPosts: ref(1), activity: ref(1) }
  watch([period, language], () => {
    pages.topPosts.value = 1
    pages.activity.value = 1
  }, { flush: 'sync' })

  function allowed(key) {
    return canAccess(adminPermissions.value, `GET /api/admin/${dashboardEndpoints[key]}`)
  }

  const regions = {}
  for (const key of Object.keys(dashboardEndpoints)) {
    const region = useAdminRegion(signal => readDashboard(key, {
      period: period.value, language: language.value, page: pages[key]?.value, signal,
    }), () => allowed(key))
    const sources = [() => allowed(key), () => adminProfile.value?.id]
    if (key === 'trends' || pages[key]) sources.push(period, language)
    if (pages[key]) sources.push(pages[key])
    async function load() {
      const result = await region.load()
      if (pages[key] && result?.meta?.last_page < pages[key].value) {
        pages[key].value = Math.max(1, result.meta.last_page)
      }
    }
    regions[key] = { state: region.state, load }
    watch(sources, load, { immediate: true })
  }

  const filtered = computed(() => allowed('trends') || allowed('topPosts') || allowed('activity'))
  const loading = computed(() => Object.values(regions).some(region => region.state.loading))
  const refresh = () => {
    for (const key of Object.keys(regions)) {
      if (allowed(key)) regions[key].load()
    }
  }
  return { period, language, pages, regions, allowed, filtered, loading, refresh }
}
