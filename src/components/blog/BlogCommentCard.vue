<script setup>
import { computed, ref } from 'vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseCopyButton from '../base/BaseCopyButton.vue'
import BaseKebabMenu from '../base/BaseKebabMenu.vue'
import BlogCommentStatus from './BlogCommentStatus.vue'
import { formatApiDateTime } from '../../utils/dates.js'
import { toPersianDigits as num } from '../../utils/digits.js'

const props = defineProps({ item: { type: Object, required: true }, can: { type: Function, required: true }, disabled: Boolean })
const emit = defineEmits(['action', 'filter'])
const expanded = ref(false)
const long = computed(() => props.item.body.length > 280 || props.item.body.split('\n').length > 4)
const more = computed(() => [
  ...(props.can('comments.show') || props.can('comments.history') ? [{ id: 'details', label: props.can('comments.history') ? 'جزئیات و سابقه رسیدگی' : 'مشاهده جزئیات', icon: 'document-text', disabled: props.disabled }] : []),
  ...(props.can('comments.moderate') && props.item.status !== 'pending' ? [{ id: 'pending', label: 'بازگشت به انتظار بررسی', icon: 'clock', disabled: props.disabled }] : []),
  ...(props.can('comments.moderate') && props.item.status !== 'spam' ? [{ id: 'spam', label: 'علامت‌گذاری هرزنامه', icon: 'danger', tone: 'danger', disabled: props.disabled }] : []),
])
function action(value) { if (!props.disabled) emit('action', props.item, value) }
</script>
<template>
  <article
    class="comment-row"
    :class="[`is-${item.status}`, { 'is-staff': item.is_staff }]"
    :aria-label="`دیدگاه بلاگ ${item.id}`"
  >
    <header class="comment-row-heading">
      <span
        class="comment-avatar"
        :class="{ 'is-admin': item.is_staff }"
      ><BaseIcon
        v-if="item.is_staff"
        name="shield-tick"
      /><span
        v-else
        aria-hidden="true"
      >{{ [...item.name][0] || 'م' }}</span></span>
      <div class="comment-author">
        <strong dir="auto">{{ item.name || 'مهمان' }}</strong><span
          v-if="item.is_staff"
          class="comment-admin-label"
        >{{ item.parent_id === null ? 'مدیر' : 'پاسخ رسمی' }}</span>
        <small><time :datetime="item.created_at">{{ formatApiDateTime(item.created_at) }}</time><bdi dir="ltr">#{{ item.id }}</bdi></small>
      </div>
      <BlogCommentStatus :status="item.status" />
    </header>
    <div class="comment-content">
      <button
        type="button"
        class="comment-post-link"
        :disabled="disabled"
        :aria-label="`دیدگاه‌های مقاله ${item.post_id}`"
        @click="emit('filter', { post_id: String(item.post_id) })"
      >
        <BaseIcon name="document-text" /><span>مقاله شماره {{ num(item.post_id) }}</span><BaseIcon name="arrow-left-01" />
      </button>
      <div
        v-if="item.parent_id !== null"
        class="comment-parent-context"
      >
        <BaseIcon name="messages" /><div>
          <span>در پاسخ به <button
            type="button"
            class="comment-text-button"
            :disabled="disabled"
            :aria-label="`نمایش پاسخ‌های دیدگاه ${item.parent_id}`"
            @click="emit('filter', { parent_id: String(item.parent_id) })"
          >دیدگاه <bdi dir="ltr">#{{ item.parent_id }}</bdi></button></span>
        </div>
      </div>
      <p
        class="comment-body"
        :class="{ 'is-collapsed': long && !expanded }"
        dir="auto"
      >
        {{ item.body }}
      </p>
      <button
        v-if="long"
        type="button"
        class="comment-text-button comment-expand"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        {{ expanded ? 'نمایش کمتر' : 'خواندن ادامه دیدگاه' }}<BaseIcon :name="expanded ? 'arrow-up-01' : 'arrow-down-01'" />
      </button>
      <div class="comment-reactions">
        <button
          type="button"
          class="comment-text-button"
          :disabled="disabled"
          :aria-label="`نمایش پاسخ‌های دیدگاه ${item.id}`"
          @click="emit('filter', { parent_id: String(item.id) })"
        >
          <BaseIcon name="messages" />نمایش پاسخ‌ها
        </button>
        <span v-if="item.depth >= 3"><BaseIcon name="info-circle" />آخرین سطح پاسخ</span>
      </div>
    </div>
    <footer class="comment-row-footer">
      <div class="comment-actions">
        <button
          v-if="can('comments.reply') && item.depth < 3"
          type="button"
          class="comment-action is-reply"
          :disabled="disabled"
          :aria-label="`پاسخ به دیدگاه ${item.id}`"
          @click="action('reply')"
        >
          <BaseIcon name="message-text" />پاسخ دادن
        </button>
        <button
          v-if="can('comments.moderate') && item.status !== 'approved'"
          type="button"
          class="comment-action is-approve"
          :disabled="disabled"
          :aria-label="`تأیید دیدگاه ${item.id}`"
          @click="action('approved')"
        >
          <BaseIcon name="tick-circle" />تأیید
        </button>
        <button
          v-if="can('comments.moderate') && item.status !== 'rejected'"
          type="button"
          class="comment-action is-reject"
          :disabled="disabled"
          :aria-label="`رد دیدگاه ${item.id}`"
          @click="action('rejected')"
        >
          <BaseIcon name="close-circle" />رد
        </button>
        <BaseKebabMenu
          v-if="more.length"
          :items="more"
          :label="`عملیات بیشتر دیدگاه ${item.id}`"
          @select="action"
        />
      </div>
      <BaseCopyButton
        :value="item.body"
        label="متن دیدگاه"
      />
    </footer>
  </article>
</template>
