<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue'
import { sanitizeBlogHtml } from '../../utils/blogHtml.js'
import { readBlogAsset } from '../../services/blog.js'
import { useBlogAccess } from '../../composables/useBlog.js'
import { currentAdminToken } from '../../services/adminSession.js'
const props = defineProps({ html: { type: String, default: '' } })
const content = ref(''), can = useBlogAccess(), safe = computed(() => sanitizeBlogHtml(props.html))
let generation = 0, urls = []
function revoke() { urls.forEach(url => URL.revokeObjectURL(url)); urls = [] }
watch([safe, () => currentAdminToken(), () => can('assets.show')], async ([html, token, allowed]) => {
  const current = ++generation; revoke(); content.value = html
  if (!allowed || !token) return
  const template = document.createElement('template'); template.innerHTML = html
  const ids = [...new Set([...template.content.querySelectorAll('img[data-blog-asset]')].map(img => img.getAttribute('data-blog-asset')))]
  await Promise.allSettled(ids.map(async id => {
    try {
      const blob = await readBlogAsset(id, 'main')
      if (current !== generation) return
      const url = URL.createObjectURL(blob); urls.push(url)
      template.content.querySelectorAll('img').forEach(img => { if (img.getAttribute('data-blog-asset') === id) img.src = url })
    } catch { /* Keep alt text when image permission or delivery fails. */ }
  }))
  if (current === generation) content.value = template.innerHTML
}, { immediate: true })
onScopeDispose(() => { generation++; revoke() })
</script>
<template>
  <!-- Only allowlisted HTML and locally created authenticated blob URLs reach this boundary. -->
  <!-- eslint-disable vue/no-v-html -->
  <div
    class="blog-prose"
    v-html="content"
  />
  <!-- eslint-enable vue/no-v-html -->
</template>
