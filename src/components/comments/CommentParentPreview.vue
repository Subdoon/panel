<script setup>
import { computed, watch } from 'vue'
import { RouterLink } from 'vue-router'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import CommentStatus from './CommentStatus.vue'
import { adminPermissions } from '../../services/adminSession.js'
import { commentPermissions, readComment } from '../../services/comments.js'
import { commentId } from '../../utils/comments.js'
import { canAccess } from '../../utils/permissions.js'
import { useAdminRegion } from '../../composables/useAdminRegion.js'
const props = defineProps({ parentId: { type: String, default: '' }, postId: { type: String, default: '' }, selfId: { type: [String, Number], default: null } })
const id = computed(() => commentId(props.parentId))
const allowed = computed(() => canAccess(adminPermissions.value, commentPermissions.show) && Boolean(id.value) && id.value !== String(props.selfId))
const { state, load, reset } = useAdminRegion(signal => readComment(id.value, { signal }), () => allowed.value)
watch([id, allowed], () => { if (allowed.value) load(); else reset() }, { immediate: true })
</script>
<template>
  <div
    v-if="id"
    class="comment-parent-preview"
  >
    <p
      v-if="id === String(selfId)"
      class="field-error"
      role="alert"
    >
      کامنت نمی‌تواند پاسخ به خودش باشد.
    </p>
    <p
      v-else-if="!allowed"
      class="comment-help"
    >
      کامنت والد: <bdi dir="ltr">#{{ id }}</bdi> · مجوز مشاهدهٔ متن والد را ندارید.
    </p>
    <BaseSkeleton
      v-else-if="state.loading"
      style="height: 88px"
      aria-label="در حال دریافت کامنت والد"
    />
    <BaseErrorState
      v-else-if="state.error"
      :message="state.error"
      :retryable="![403, 404].includes(state.status)"
      @retry="load"
    />
    <template v-else-if="state.data">
      <div class="comment-parent-preview-heading">
        <RouterLink :to="{ name: 'comment-edit', params: { commentId: id } }">
          مشاهده کامنت والد <bdi dir="ltr">#{{ id }}</bdi>
        </RouterLink><CommentStatus :status="state.data.status" />
      </div><p
        class="comment-body"
        dir="auto"
      >
        {{ state.data.body }}
      </p>
      <p
        v-if="postId && String(state.data.post_id) !== commentId(postId)"
        class="field-error"
        role="alert"
      >
        این کامنت به اثر دیگری تعلق دارد؛ والد و کامنت باید مربوط به یک اثر باشند.
      </p>
    </template>
  </div>
</template>
