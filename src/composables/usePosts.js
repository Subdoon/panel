import { computed, onScopeDispose, reactive, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { listPosts, postPermissions, readPostStats } from '../services/posts.js'
import { canAccess } from '../utils/permissions.js'
import { normalizePostFilters, postFilterChips, postFilterDefaults, postQuery } from '../utils/posts.js'

export function usePosts(route, router) {
  const list = reactive({ data: [], meta: null, loading: false, error: '', status: 0 })
  const stats = reactive({ data: null, loading: false, error: '', status: 0 })
  const parsed = computed(() => {
    try { return { filters: normalizePostFilters(route.query), error: '' } }
    catch (error) { return { filters: { ...postFilterDefaults }, error: Object.values(error.errors || {}).join(' ') || error.message } }
  })
  const filters = computed(() => parsed.value.filters)
  const queryError = computed(() => parsed.value.error)
  const chips = computed(() => postFilterChips(filters.value))
  const can = key => canAccess(adminPermissions.value, postPermissions[key])
  const requests = new Map()
  let disposed = false

  async function load(key) {
    requests.get(key)?.abort()
    const controller = new AbortController()
    requests.set(key, controller)
    const region = key === 'list' ? list : stats
    Object.assign(region, { data: key === 'list' ? [] : null, meta: null, loading: false, error: '', status: 0 })
    if (disposed || !can(key) || (key === 'list' && queryError.value)) return
    region.loading = true
    try {
      const result = key === 'list' ? await listPosts(filters.value, { signal: controller.signal }) : await readPostStats({ signal: controller.signal })
      if (requests.get(key) !== controller || controller.signal.aborted || !can(key) || disposed) return
      if (key === 'list' && result.meta.current_page > result.meta.last_page) {
        await router.replace({ path: route.path, query: postQuery({ ...filters.value, page: result.meta.last_page }) })
        return
      }
      Object.assign(region, { data: result.data, meta: result.meta || null })
    } catch (error) {
      if (controller.signal.aborted || requests.get(key) !== controller || disposed) return
      region.error = error.status === 422 ? 'فیلترهای درخواست پذیرفته نشدند. گزینه‌ها را بررسی و دوباره تلاش کنید.' : error.message || 'دریافت اطلاعات انجام نشد.'
      region.status = error.status
    } finally {
      if (requests.get(key) === controller && !disposed) region.loading = false
    }
  }
  function apply(values) { return router.push({ path: route.path, query: postQuery({ ...values, page: 1 }) }) }
  function reset() { return router.push({ path: route.path, query: {} }) }
  function sortBy(sort) { return apply({ ...filters.value, sort, direction: filters.value.sort === sort && filters.value.direction === 'asc' ? 'desc' : 'asc' }) }
  function changePage(page) {
    if (list.loading || !list.meta || page < 1 || page > list.meta.last_page) return
    return router.push({ path: route.path, query: postQuery({ ...filters.value, page }) })
  }
  function removeChip(chip) {
    const value = chip.value ? filters.value[chip.key].split(',').filter(item => item !== chip.value).join(',') : ''
    return apply({ ...filters.value, [chip.key]: value })
  }
  function refresh() { return Promise.allSettled(['list', 'stats'].map(load)) }

  watch([() => route.query, adminPermissions], () => load('list'), { immediate: true })
  watch(adminPermissions, () => load('stats'), { immediate: true })
  onScopeDispose(() => { disposed = true; for (const controller of requests.values()) controller.abort() })
  return { list, stats, filters, queryError, chips, can, apply, reset, sortBy, changePage, removeChip, refresh, load }
}
