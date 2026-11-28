<script setup>
import { NodeViewWrapper } from '@tiptap/vue-3'
import BlogAssetImage from './BlogAssetImage.vue'
defineProps({ node: { type: Object, required: true } })
</script>
<template>
  <NodeViewWrapper
    class="blog-inline-image"
    contenteditable="false"
  >
    <BlogAssetImage
      :asset-id="node.attrs.assetId"
      :alt="node.attrs.alt"
      variant="main"
    /><small v-if="node.attrs.alt">{{ node.attrs.alt }}</small>
  </NodeViewWrapper>
</template>
<style scoped>.blog-inline-image { margin-block: 18px; } .blog-inline-image :deep(.blog-asset-image) { height: auto; min-height: 120px; } .blog-inline-image :deep(img) { max-height: 600px; object-fit: contain; } small { display: block; text-align: center; color: var(--text-secondary); }</style>
