<script setup>
import { computed, ref, watch } from 'vue'
import BaseIcon from '../base/BaseIcon.vue'
import { validContentImageUrl } from '../../utils/contentImage.js'
const props = defineProps({ post: { type: Object, required: true }, collection: { type: String, default: 'post_thumbnail', validator: value => ['post_thumbnail', 'post_cover'].includes(value) } })
const failed = ref(false)
const source = computed(() => {
  const key = props.collection === 'post_cover' ? 'cover_path' : 'thumbnail_path'
  const path = props.post.meta?.[key]
  return validContentImageUrl(path) ? path : props.post.images?.find(image => image.collection === props.collection && validContentImageUrl(image.url))?.url
})
watch(source, () => { failed.value = false })
</script>

<template>
  <span
    class="post-visual"
    :class="collection === 'post_cover' ? 'post-visual--cover' : 'post-visual--thumbnail'"
    aria-hidden="true"
  >
    <img
      v-if="source && !failed"
      :src="source"
      alt=""
      loading="lazy"
      referrerpolicy="no-referrer"
      @error="failed = true"
    />
    <span
      v-else
      class="post-visual-fallback"
    ><BaseIcon name="monitor" /><span>ساب‌دون</span></span>
  </span>
</template>

<style scoped>
.post-visual { display: block; flex: none; width: 48px; aspect-ratio: 128 / 192; overflow: hidden; border: 1px solid var(--border); border-radius: 9px; background: var(--surface-soft); }
.post-visual--cover { aspect-ratio: 16 / 9; }
img { display: block; width: 100%; height: 100%; object-fit: cover; }
.post-visual-fallback { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 100%; background: linear-gradient(145deg, var(--primary-light), var(--surface-soft)); color: var(--primary); }
.post-visual-fallback > span { font-size: 8px; opacity: .75; }
.post-visual-fallback .iconsax-icon { width: 23px; height: 23px; }
</style>
