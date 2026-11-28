<script setup>
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import BaseIcon from '../base/BaseIcon.vue'
import BaseKebabMenu from '../base/BaseKebabMenu.vue'
import { commentStatusLocked } from '../../utils/comments.js'
const props = defineProps({ item: { type: Object, required: true }, allowed: { type: Function, required: true }, query: { type: Object, default: () => ({}) }, disabled: Boolean, detail: Boolean, quickReply: Boolean })
const emit = defineEmits(['action', 'reply'])
const router = useRouter()
const more = computed(() => [
  ...(props.allowed('show') && !props.detail ? [{ id: 'detail', label: props.allowed('update') ? 'ویرایش و جزئیات' : 'مشاهده جزئیات', icon: 'edit', disabled: props.disabled }] : []),
  ...(props.allowed('status') && props.item.status !== 'pending' && !commentStatusLocked(props.item) ? [{ id: 'pending', label: 'بازگشت به انتظار بررسی', icon: 'clock', disabled: props.disabled }] : []),
  ...(props.allowed('delete') ? [{ id: 'delete', label: 'حذف دیدگاه و پاسخ‌ها', icon: 'trash', tone: 'danger', disabled: props.disabled }] : []),
])
function select(action) {
  if (props.disabled) return
  if (action === 'detail' && props.allowed('show')) router.push({ name: 'comment-edit', params: { commentId: String(props.item.id) }, query: props.query })
  else emit('action', props.item, action)
}
</script>
<template>
  <div class="comment-actions">
    <button
      v-if="quickReply && allowed('create')"
      type="button"
      class="comment-action is-reply"
      :disabled="disabled"
      :aria-label="`پاسخ به دیدگاه ${item.id}`"
      @click="emit('reply', item)"
    >
      <BaseIcon name="message-text" />پاسخ دادن
    </button>
    <RouterLink
      v-else-if="allowed('create')"
      :to="{ name: 'comment-create', query: { ...query, reply_to: String(item.id), reply_post: String(item.post_id) } }"
      class="comment-action is-reply"
      :aria-disabled="disabled || undefined"
      :aria-label="`پاسخ به دیدگاه ${item.id}`"
      @click="disabled && $event.preventDefault()"
    >
      <BaseIcon name="message-text" />پاسخ دادن
    </RouterLink>
    <button
      v-if="allowed('status') && item.status !== 'approved'"
      type="button"
      class="comment-action is-approve"
      :disabled="disabled"
      :aria-label="`تأیید دیدگاه ${item.id}`"
      @click="emit('action', item, 'approved')"
    >
      <BaseIcon name="tick-circle" />تأیید
    </button>
    <button
      v-if="allowed('status') && item.status !== 'rejected' && !commentStatusLocked(item)"
      type="button"
      class="comment-action is-reject"
      :disabled="disabled"
      :aria-label="`رد دیدگاه ${item.id}`"
      @click="emit('action', item, 'rejected')"
    >
      <BaseIcon name="close-circle" />رد
    </button>
    <BaseKebabMenu
      v-if="more.length"
      :items="more"
      :label="`عملیات بیشتر دیدگاه ${item.id}`"
      @select="select"
    />
  </div>
</template>
