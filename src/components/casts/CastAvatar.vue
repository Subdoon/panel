<script setup>
import { computed, ref, watch } from 'vue'
import BaseIcon from '../base/BaseIcon.vue'
import { validContentImageUrl } from '../../utils/contentImage.js'
const props = defineProps({ source: { type: String, default: '' }, name: { type: String, default: '' } })
const failed = ref(false)
const url = computed(() => validContentImageUrl(props.source) ? props.source : '')
watch(url, () => { failed.value = false })
</script>
<template>
  <span
    class="cast-avatar"
    aria-hidden="true"
  >
    <img
      v-if="url && !failed"
      :src="url"
      alt=""
      loading="lazy"
      referrerpolicy="no-referrer"
      @error="failed = true"
    />
    <span
      v-else
      class="cast-avatar-fallback"
    ><span v-if="name.trim()">{{ name.trim().slice(0, 1) }}</span><BaseIcon
      v-else
      name="user"
    /></span>
  </span>
</template>
<style scoped>
.cast-avatar { display: block; flex: none; width: 50px; aspect-ratio: 1; overflow: hidden; border: 1px solid var(--border); border-radius: 14px; background: var(--surface-soft); }
img { width: 100%; height: 100%; display: block; object-fit: cover; }
.cast-avatar-fallback { display: grid; place-items: center; width: 100%; height: 100%; color: var(--primary); background: var(--primary-light); font-size: 20px; font-weight: 700; }
.cast-avatar-fallback .iconsax-icon { width: 28px; height: 28px; }
</style>
