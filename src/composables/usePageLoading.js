import { onScopeDispose, toValue, watch } from 'vue'
import { useRoute } from 'vue-router'
import { pageLoading } from '../services/pageLoading.js'

export function usePageLoading(source) {
  const route = useRoute()
  const key = Symbol('page-loading')
  watch([() => route.fullPath, () => toValue(source)], ([path, loading]) => {
    pageLoading.setRegion(key, path, loading)
  }, { immediate: true })
  onScopeDispose(() => pageLoading.removeRegion(key))
}
