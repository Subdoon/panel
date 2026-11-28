<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import '../../styles/comments.css'
defineProps({ region: Boolean, editor: Boolean })
</script>
<template>
  <div
    v-if="editor"
    class="comment-editor-grid"
    aria-hidden="true"
  >
    <BaseCard class="comment-section">
      <BaseSkeleton style="height: 22px; width: 40%" /><BaseSkeleton style="height: 80px; margin-block: 24px" /><BaseSkeleton style="height: 250px" /><BaseSkeleton style="height: 50px; margin-block-start: 24px" />
    </BaseCard>
    <BaseCard class="comment-section">
      <BaseSkeleton style="height: 22px; width: 60%" /><BaseSkeleton
        v-for="n in 4"
        :key="n"
        style="height: 48px; margin-block-start: 24px"
      />
    </BaseCard>
  </div>
  <div
    v-else-if="region"
    class="comment-list"
    aria-hidden="true"
  >
    <div
      v-for="n in 4"
      :key="n"
      class="comment-row"
    >
      <div class="comment-row-heading">
        <BaseSkeleton style="height: 42px; width: 42px; flex: none; border-radius: 14px" /><div style="flex: 1">
          <BaseSkeleton style="height: 14px; width: 35%" /><BaseSkeleton style="height: 10px; width: 25%; margin-block-start: 10px" />
        </div><BaseSkeleton style="height: 28px; width: 85px" />
      </div>
      <div class="comment-content">
        <BaseSkeleton style="height: 26px; width: 145px; margin-block: 16px" /><BaseSkeleton style="height: 16px; width: 90%" /><BaseSkeleton style="height: 16px; width: 65%; margin-block: 10px 20px" />
      </div>
      <div class="comment-row-footer">
        <BaseSkeleton style="height: 36px; width: 240px; max-width: 100%" />
      </div>
    </div>
  </div>
  <div
    v-else
    class="comments-page"
    aria-hidden="true"
  >
    <div class="comment-hero">
      <div style="width: 100%">
        <BaseSkeleton style="height: 14px; width: 130px" /><BaseSkeleton style="height: 32px; width: 200px; max-width: 100%; margin-block: 14px 10px" /><BaseSkeleton style="height: 16px; width: 65%" />
      </div>
    </div>
    <BaseCard class="comments-library">
      <div class="comment-library-heading">
        <div class="comment-status-tabs">
          <BaseSkeleton
            v-for="n in 4"
            :key="n"
            style="height: 40px; width: 85px"
          />
        </div>
      </div><div class="comment-toolbar">
        <BaseSkeleton style="height: 46px" /><BaseSkeleton style="height: 46px; width: 140px" />
      </div>
    </BaseCard>
    <div>
      <div class="comment-list-caption">
        <BaseSkeleton style="height: 40px; width: 160px" />
      </div><CommentsSkeleton region />
    </div>
  </div>
</template>
