<script setup>
import { ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import '../styles/blog.css'
import BlogAssetLibrary from '../components/blog/BlogAssetLibrary.vue'
import BlogAssetUpload from '../components/blog/BlogAssetUpload.vue'
import BlogDialog from '../components/blog/BlogDialog.vue'
import { useBlogAccess } from '../composables/useBlog.js'
const can = useBlogAccess(), library = ref(null), upload = ref(false), pending = ref(false)
function uploaded() { upload.value = false; if (can('assets.index')) library.value?.reload() }
onBeforeRouteLeave(() => !pending.value)
</script>
<template>
  <div class="blog-page">
    <header class="blog-hero">
      <div><span class="blog-eyebrow"><BaseIcon name="gallery" /> گالری خصوصی بلاگ</span><h1>تصویر درست، کنار کلمهٔ درست.</h1><p>تصاویر مقاله‌ها و دسته‌ها را یکجا نگه دارید؛ نسخه‌های بهینه پس از بارگذاری ساخته می‌شوند.</p></div>
    </header><section class="blog-panel">
      <BlogAssetLibrary ref="library" />
    </section><BaseCreateFab
      v-if="can('assets.store')"
      label="بارگذاری تصویر بلاگ"
      :disabled="pending"
      @click="upload = true"
    /><BlogDialog
      v-if="upload"
      title="بارگذاری تصویر بلاگ"
      :pending="pending"
      @close="upload = false"
    >
      <BlogAssetUpload
        @busy="pending = $event"
        @uploaded="uploaded"
      />
    </BlogDialog>
  </div>
</template>
