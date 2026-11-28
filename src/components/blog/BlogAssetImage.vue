<script setup>
import { onScopeDispose, ref, watch } from 'vue'
import BaseIcon from '../base/BaseIcon.vue'
import { readBlogAsset } from '../../services/blog.js'
import { currentAdminToken } from '../../services/adminSession.js'
import { useBlogAccess } from '../../composables/useBlog.js'
const props = defineProps({ assetId: { type: String, default: '' }, alt: { type: String, default: '' }, title: { type: String, default: '' }, variant: { type: String, default: 'thumbnail' } })
const can = useBlogAccess(), src = ref(''), error = ref(''), loading = ref(false)
let generation = 0
function revoke() { if (src.value) URL.revokeObjectURL(src.value); src.value = '' }
watch([() => props.assetId, () => props.variant, () => currentAdminToken(), () => can(props.variant === 'main' ? 'assets.show' : props.variant === 'thumbnail' ? 'assets.thumbnail' : 'assets.variant')], async ([id, variant, token, allowed]) => {
  const current = ++generation; revoke(); error.value = ''; loading.value = false
  if (!id) return
  if (!token || !allowed) { error.value = 'نمایش تصویر به مجوز دریافت آن نیاز دارد.'; return }
  loading.value = true
  try { const blob = await readBlogAsset(id, variant); if (current === generation) src.value = URL.createObjectURL(blob) }
  catch { if (current === generation) error.value = 'تصویر دریافت نشد.' }
  finally { if (current === generation) loading.value = false }
}, { immediate: true })
onScopeDispose(() => { generation++; revoke() })
</script>
<template>
  <span
    class="blog-asset-image"
    :aria-busy="loading"
  ><img
    v-if="src"
    :src="src"
    :alt="alt"
    :title="title || undefined"
    loading="lazy"
  /><span
    v-else
    class="blog-image-placeholder"
    :title="error"
  ><BaseIcon :name="assetId ? 'gallery' : 'document-text'" /><small v-if="error">{{ error }}</small><span
    v-else-if="loading"
    class="sr-only"
  >در حال دریافت تصویر</span></span></span>
</template>
