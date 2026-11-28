<script setup>
import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import BaseIdSelect from '../base/BaseIdSelect.vue'
import { adminPermissions } from '../../services/adminSession.js'
import { listPosts, postPermissions } from '../../services/posts.js'
import { canAccess } from '../../utils/permissions.js'
defineOptions({ inheritAttrs: false })
const props = defineProps({ modelValue: { type: [String, Number], default: '' }, known: { type: Object, default: null }, disabled: Boolean })
const emit = defineEmits(['update:modelValue'])
const allowed = computed(() => canAccess(adminPermissions.value, postPermissions.list)), query = ref('')
const state = reactive({ rows: [], loading: false, error: '', page: 0, last: 0 })
let request, timer, disposed = false
const options = computed(() => {
  const rows = [...state.rows]
  if (props.known && !rows.some(post => String(post.id) === String(props.known.id))) rows.unshift(props.known)
  return rows.map(post => ({ value: String(post.id), label: `${post.title_fa || post.title} · شناسه ${post.id}` }))
})
async function load(more = false) {
  if (disposed || !allowed.value || props.disabled || more && (state.loading || state.page >= state.last)) return
  request?.abort(); const current = request = new AbortController(), page = more ? state.page + 1 : 1
  state.loading = true; state.error = ''
  try {
    const result = await listPosts({ q: query.value, page, per_page: 30 }, { signal: current.signal })
    if (disposed || request !== current || current.signal.aborted || !allowed.value) return
    state.rows = [...new Map((more ? [...state.rows, ...result.data] : result.data).map(post => [String(post.id), post])).values()]
    state.page = page; state.last = result.meta.last_page
  } catch (error) { if (!disposed && request === current && !current.signal.aborted) state.error = error.message }
  finally { if (request === current) state.loading = false }
}
function reset() { request?.abort(); request = null; clearTimeout(timer); Object.assign(state, { rows: [], loading: false, error: '', page: 0, last: 0 }) }
function search(value) { query.value = value; reset(); timer = setTimeout(() => load(), 300) }
watch(allowed, value => { if (!value) reset() })
onScopeDispose(() => { disposed = true; reset() })
</script>
<template>
  <BaseIdSelect
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :disabled="disabled"
    aria-label="اثر مرتبط"
    :searchable="allowed"
    :remote="allowed"
    :search-query="query"
    :loading="state.loading"
    :error="state.error"
    :has-more="state.page < state.last"
    search-label="جست‌وجوی فیلم و سریال"
    placeholder="انتخاب اثر یا ورود شناسه"
    @update:model-value="emit('update:modelValue', $event)"
    @open="load()"
    @search="search"
    @search-submit="load()"
    @retry="load()"
    @load-more="load(true)"
  />
</template>
