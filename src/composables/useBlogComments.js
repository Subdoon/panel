import { computed, reactive, watch } from 'vue'
import { listBlog } from '../services/blog.js'
import { blogCommentQuery, blogCommentRouteQuery } from '../utils/blogComments.js'
import { useBlogAccess } from './useBlog.js'
import { useAdminRegion } from './useAdminRegion.js'

export function useBlogComments(route, router) {
  const can = useBlogAccess(), filters = reactive(blogCommentQuery(route?.query))
  const query = computed(() => blogCommentRouteQuery(filters))
  const region = useAdminRegion(() => listBlog('comments', { page: filters.page, perPage: Number(filters.per_page), filters: { ...filters } }), () => can('comments.index'))
  async function load() {
    const result = await region.load()
    if (result && result.meta.current_page > result.meta.last_page) await change({ page: result.meta.last_page }, false)
  }
  async function change(values, resetPage = true) {
    Object.assign(filters, values, resetPage ? { page: 1 } : {})
    if (router) await router.replace({ query: query.value })
    return load()
  }
  const reset = () => change({ status: '', post_id: '', parent_id: '', unanswered: false })
  if (route) watch(() => route.query, value => {
    const next = blogCommentQuery(value)
    if (Object.keys(next).some(key => next[key] !== filters[key])) { Object.assign(filters, next); load() }
  })
  watch(() => can('comments.index'), value => { if (value) load() }, { immediate: true })
  return { list: region.state, filters, can, load, change, reset }
}
