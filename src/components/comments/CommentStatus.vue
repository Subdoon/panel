<script setup>
import { commentStatusLabel } from '../../utils/comments.js'
defineProps({ status: { type: String, required: true } })
</script>
<template>
  <span
    class="comment-status"
    :class="`is-${status}`"
  ><span aria-hidden="true" />{{ commentStatusLabel(status) }}</span>
</template>
