<script setup>
import { blogStatusLabel } from '../../utils/blog.js'
defineProps({ status: { type: String, required: true } })
</script>
<template>
  <span
    class="comment-status"
    :class="`is-${status}`"
  ><span aria-hidden="true" />{{ blogStatusLabel(status) }}</span>
</template>
