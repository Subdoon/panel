<script setup>
import { blogStatusLabel } from '../../utils/blog.js'
defineProps({ status: { type: String, required: true } })
</script>
<template>
  <span
    class="blog-badge"
    :data-status="status"
  ><i />{{ blogStatusLabel(status) }}</span>
</template>
