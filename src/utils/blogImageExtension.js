import { Node, mergeAttributes } from '@tiptap/core'
import { VueNodeViewRenderer } from '@tiptap/vue-3'
import BlogImageNode from '../components/blog/BlogImageNode.vue'
import { isBlogAssetId } from './blogHtml.js'
export const BlogImageExtension = Node.create({
  name: 'blogImage', group: 'block', atom: true, draggable: true,
  addAttributes() { return { assetId: { default: '', parseHTML: node => node.getAttribute('data-blog-asset'), renderHTML: attrs => ({ 'data-blog-asset': attrs.assetId }) }, alt: { default: '' } } },
  parseHTML() { return [{ tag: 'img[data-blog-asset]', getAttrs: node => isBlogAssetId(node.getAttribute('data-blog-asset')) ? {} : false }] },
  renderHTML({ HTMLAttributes }) { return ['img', mergeAttributes(HTMLAttributes)] },
  addNodeView() { return VueNodeViewRenderer(BlogImageNode) },
})
