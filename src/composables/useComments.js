import { computed, reactive, watch } from 'vue'
import { adminPermissions } from '../services/adminSession.js'
import { commentPermissions, listComments } from '../services/comments.js'
import { commentQuery, commentRouteQuery } from '../utils/comments.js'
import { canAccess } from '../utils/permissions.js'
import { useAdminRegion } from './useAdminRegion.js'
import { useCommentModeration } from './useCommentModeration.js'

export function useComments(route, router) {
  const filters = reactive(commentQuery(route?.query))
  const allowed = action => canAccess(adminPermissions.value, commentPermissions[action])
  const returnQuery = computed(() => commentRouteQuery(filters))
  const region = useAdminRegion(signal => listComments(filters, { signal }), () => allowed('list'))
  const moderation = useCommentModeration(allowed, () => load(), () => allowed('list'))
  async function load() {
    const result = await region.load()
    if (result && result.meta.current_page > result.meta.last_page) await change({ page: result.meta.last_page }, false)
  }
  async function change(values, resetPage = true) {
    Object.assign(filters, values, resetPage ? { page: 1 } : {})
    if (router) await router.replace({ query: returnQuery.value })
    return load()
  }
  const reset = () => change({ q: '', status: '', post_id: '', user_id: '' })
  if (route) watch(() => route.query, query => {
    const next = commentQuery(query)
    if (Object.keys(next).some(key => filters[key] !== next[key])) { Object.assign(filters, next); load() }
  })
  watch(() => allowed('list'), value => { if (value) load() }, { immediate: true })
  return { list: region.state, filters, allowed, returnQuery, load, change, reset, ...moderation }
}
