<script setup>
import { computed, ref, watch } from 'vue'
import BaseIcon from '../base/BaseIcon.vue'
import { validContentImageUrl } from '../../utils/contentImage.js'
const props = defineProps({ src: { type: String, default: '' } })
const failed = ref(false), source = computed(() => validContentImageUrl(props.src) ? props.src : '')
watch(source, () => { failed.value = false })
</script>
<template>
  <span
    class="cast-avatar"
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
    <BaseIcon
      v-else
      name="user"
    />
  </span>
</template>
<style scoped>
.cast-avatar { display: grid; place-items: center; flex: none; width: 52px; height: 62px; overflow: hidden; border: 1px solid var(--border); border-radius: 12px; background: var(--primary-light); color: var(--primary); }
img { width: 100%; height: 100%; object-fit: cover; }
.iconsax-icon { width: 24px; height: 24px; }
</style>
