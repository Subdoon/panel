<script setup>
import BaseSkeleton from '../base/BaseSkeleton.vue'
import CommentsSkeleton from '../comments/CommentsSkeleton.vue'
import '../../styles/blog.css'
defineProps({ layout: { type: String, default: 'blog-posts' } })
</script>
<template>
  <CommentsSkeleton v-if="layout === 'blog-comments'" />
  <div
    v-else
    class="blog-page"
    aria-hidden="true"
  >
    <div
      v-if="layout === 'blog-editor'"
      class="blog-heading"
    >
      <BaseSkeleton
        style="height: 20px; width: 150px"
      />
    </div>
    <header
      v-else
      class="blog-hero"
    >
      <div
        class="blog-stack"
        style="width: 70%"
      >
        <BaseSkeleton
          style="height: 16px; width: 110px"
        /><BaseSkeleton
          style="height: 36px; width: 75%"
        /><BaseSkeleton style="height: 18px" />
      </div>
      <BaseSkeleton class="blog-hero-art" />
    </header>
    <div
      v-if="layout === 'blog-editor'"
      class="blog-editor-layout"
    >
      <div class="blog-stack">
        <div class="blog-panel">
          <BaseSkeleton style="height: 38px" />
        </div><div class="blog-panel blog-stack">
          <BaseSkeleton
            style="height: 15px; width: 90px"
          /><BaseSkeleton style="height: 44px" /><BaseSkeleton
            style="height: 15px; width: 90px"
          /><BaseSkeleton style="height: 44px" /><BaseSkeleton style="height: 94px" />
        </div><div class="blog-panel">
          <BaseSkeleton style="height: 320px" />
        </div>
      </div>
      <aside class="blog-editor-sidebar">
        <div class="blog-panel blog-stack">
          <BaseSkeleton style="height: 25px" /><BaseSkeleton
            v-for="n in 5"
            :key="n"
            style="height: 42px"
          />
        </div>
      </aside>
    </div>
    <section
      v-else
      class="blog-panel blog-stack"
    >
      <div class="blog-heading">
        <BaseSkeleton
          style="height: 30px; width: 180px"
        /><BaseSkeleton
          style="height: 36px; width: 36px"
        />
      </div>
      <BaseSkeleton
        v-if="layout === 'blog-posts' || layout === 'blog-comments'"
        style="height: 68px"
      />
      <div :class="layout === 'blog-assets' ? 'blog-library-grid' : ['blog-catalog', 'blog-posts'].includes(layout) ? 'blog-cards' : 'blog-stack'">
        <BaseSkeleton
          v-for="n in 6"
          :key="n"
          :style="{ height: layout === 'blog-posts' ? '320px' : layout === 'blog-assets' || layout === 'blog-catalog' ? '180px' : '104px' }"
        />
      </div>
    </section>
  </div>
</template>
