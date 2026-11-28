<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import '../../styles/management.css'
import '../../styles/post-editor.css'
import '../../styles/post-cast.css'

defineProps({ breadcrumb: Boolean })
</script>

<template>
  <div
    class="post-editor-form post-editor-skeleton"
    role="status"
    aria-busy="true"
    aria-label="در حال بارگذاری فرم پست"
  >
    <BaseSkeleton
      v-if="breadcrumb"
      class="editor-loading-breadcrumb"
    />
    <div class="editor-intro">
      <BaseSkeleton class="editor-intro-symbol" />
      <div class="editor-loading-copy">
        <BaseSkeleton class="editor-loading-label" /><BaseSkeleton class="editor-loading-title" /><BaseSkeleton class="editor-loading-caption" />
      </div>
    </div>
    <div class="editor-workspace">
      <BaseCard class="editor-main">
        <div class="editor-section-nav editor-loading-tabs">
          <BaseSkeleton
            v-for="index in 5"
            :key="index"
            class="editor-loading-label"
          />
        </div>
        <div class="editor-section">
          <div class="editor-section-heading">
            <BaseSkeleton class="editor-loading-title" /><BaseSkeleton class="editor-loading-caption" />
          </div>
          <div class="admin-form-grid">
            <div
              v-for="index in 12"
              :key="index"
              class="admin-field"
              :class="{ 'admin-form-wide': index <= 2 }"
            >
              <BaseSkeleton class="editor-loading-label" /><BaseSkeleton class="editor-loading-input" />
            </div>
          </div>
        </div>
      </BaseCard>
      <div class="editor-aside">
        <BaseCard class="editor-publish">
          <div class="editor-aside-heading">
            <BaseSkeleton class="editor-loading-label" />
          </div>
          <BaseSkeleton class="editor-loading-input" /><BaseSkeleton class="editor-loading-caption" />
        </BaseCard>
      </div>
    </div>
  </div>
</template>

<style scoped>
.editor-loading-breadcrumb { width: 220px; max-width: 75%; height: 16px; }
.post-editor-skeleton .editor-intro-symbol { background: var(--skeleton-base); border-color: transparent; }
.editor-loading-copy { display: grid; gap: 10px; min-width: 0; flex: 1; }
.editor-loading-label { width: 85px; max-width: 80%; height: 12px; flex: none; }
.editor-loading-title { width: 220px; max-width: 85%; height: 20px; }
.editor-loading-caption { width: 70%; height: 10px; margin-top: 10px; }
.editor-loading-tabs { align-items: center; min-height: 61px; }
.editor-loading-input { width: 100%; height: 44px; border-radius: 12px; }
.editor-loading-poster { background: var(--skeleton-base); }
</style>
