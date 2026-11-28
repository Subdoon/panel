import { onScopeDispose, reactive, ref, watch } from 'vue'
import { createPostFromImdb } from '../services/posts.js'
import { toast } from '../services/toast.js'

export function useCreatePostFromImdb(allowed) {
  const draft = reactive({ imdb_id: '', status: 'draft' }), errors = ref({}), pending = ref(false)
  let controller, disposed = false
  async function submit() {
    if (!allowed.value || pending.value || disposed) return null
    errors.value = {}; pending.value = true
    const request = new AbortController(); controller = request
    try {
      const result = await createPostFromImdb(draft, { signal: request.signal })
      if (disposed || request.signal.aborted || !allowed.value) return null
      toast.success('پست از IMDb با موفقیت افزوده شد.')
      return result.data
    } catch (error) {
      if (disposed || request.signal.aborted || !allowed.value) return null
      if (error.errors && Object.keys(error.errors).length) errors.value = error.errors
      else toast.apiError(error)
      return null
    } finally { if (controller === request) pending.value = false }
  }
  function reset() { if (!pending.value) { draft.imdb_id = ''; draft.status = 'draft'; errors.value = {} } }
  watch(allowed, value => { if (!value) { controller?.abort(); pending.value = false } })
  onScopeDispose(() => { disposed = true; controller?.abort() })
  return { draft, errors, pending, submit, reset }
}
