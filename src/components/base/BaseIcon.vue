<script setup>
import { computed, useId } from 'vue'
import icons from './iconsax.js'
import { scopeSvgIds } from '../../utils/svgIds.js'
const props = defineProps({ name: { type: String, required: true, validator: (name) => name in icons } })
const id = useId()
const svg = computed(() => scopeSvgIds(icons[props.name] || '', id))
</script>

<template>
  <!-- Trusted build-time SVGs from the official package; never user/API HTML. -->
  <!-- eslint-disable vue/no-v-html -->
  <span
    class="iconsax-icon"
    aria-hidden="true"
    v-html="svg"
  />
  <!-- eslint-enable vue/no-v-html -->
</template>
