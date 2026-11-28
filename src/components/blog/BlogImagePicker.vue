<script setup>
import { nextTick, ref } from 'vue'
import BlogDialog from './BlogDialog.vue'
import BlogAssetLibrary from './BlogAssetLibrary.vue'
import BlogAssetUpload from './BlogAssetUpload.vue'
import BlogImageGuide from './BlogImageGuide.vue'
import { useBlogAccess } from '../../composables/useBlog.js'
defineProps({ recommendation: { type: Object, default: null } })
const emit = defineEmits(['close', 'select', 'busy'])
const can = useBlogAccess(), dialog = ref(null), tab = ref(can('assets.index') ? 'library' : 'upload'), pending = ref(false)
let uploadedAsset = null
function select(asset) { emit('select', asset); dialog.value.close() }
async function busy(value) { pending.value = value; emit('busy', value); if (!value && uploadedAsset) { const asset = uploadedAsset; uploadedAsset = null; await nextTick(); select(asset) } }
</script>
<template>
  <BlogDialog
    ref="dialog"
    title="انتخاب تصویر بلاگ"
    wide
    :pending="pending"
    @close="$emit('close')"
  >
    <BlogImageGuide :recommendation="recommendation" />
    <div class="blog-tabs">
      <button
        v-if="can('assets.index')"
        type="button"
        :disabled="pending"
        :aria-pressed="tab === 'library'"
        @click="tab = 'library'"
      >
        گالری تصاویر
      </button><button
        v-if="can('assets.store')"
        type="button"
        :disabled="pending"
        :aria-pressed="tab === 'upload'"
        @click="tab = 'upload'"
      >
        بارگذاری تازه
      </button>
    </div>
    <BlogAssetLibrary
      v-if="tab === 'library'"
      selectable
      @select="select"
    /><BlogAssetUpload
      v-else-if="can('assets.store')"
      @busy="busy"
      @uploaded="uploadedAsset = $event"
    />
  </BlogDialog>
</template>
