import { onScopeDispose, reactive, watch } from 'vue'

export function useAdminRegion(loader, allowed = () => true) {
  const state = reactive({ data: null, meta: null, loading: false, error: '', status: 0 })
  let request, disposed = false
  function reset() { request?.abort(); request = null; Object.assign(state, { data: null, meta: null, loading: false, error: '', status: 0 }) }
  async function load() {
    reset()
    if (disposed || !allowed()) return
    const current = new AbortController(); request = current; state.loading = true
    try {
      const result = await loader(current.signal)
      if (disposed || request !== current || current.signal.aborted || !allowed()) return
      state.data = result.data; state.meta = result.meta ?? null
      return result
    } catch (error) {
      if (disposed || request !== current || current.signal.aborted) return
      state.error = error.status === 422 ? 'فیلترها پذیرفته نشدند. مقادیر انتخاب‌شده را بررسی کنید.' : error.message
      state.status = error.status || 0
    } finally { if (!disposed && request === current) state.loading = false }
  }
  watch(allowed, value => { if (!value) reset() })
  onScopeDispose(() => { disposed = true; reset() })
  return { state, load, reset }
}
