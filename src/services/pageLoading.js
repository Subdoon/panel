import { computed, nextTick, reactive, ref, shallowRef } from 'vue'

const navigation = shallowRef(null)
const currentPath = ref('')
const regions = reactive(new Map())

export const pageLoading = {
  active: computed(() => navigation.value !== null || [...regions.values()].includes(currentPath.value)),
  setRegion(key, path, loading) {
    if (loading) regions.set(key, path)
    else regions.delete(key)
  },
  removeRegion(key) { regions.delete(key) },
}

export function installPageLoading(router) {
  function finish(to) {
    if (navigation.value === to) navigation.value = null
  }

  router.beforeEach(to => { navigation.value = to })
  router.afterEach(async (to, _from, failure) => {
    if (!failure) {
      currentPath.value = to.fullPath
      // Give the destination a chance to register its loading state before finishing navigation.
      await nextTick()
    }
    finish(to)
  })
  router.onError((_error, to) => finish(to))
}
