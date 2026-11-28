<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import BaseIcon from '../base/BaseIcon.vue'
import BaseCopyButton from '../base/BaseCopyButton.vue'
import CommentActions from './CommentActions.vue'
import CommentStatus from './CommentStatus.vue'
import { commentAuthor, commentNumber as number } from '../../utils/comments.js'
import { formatApiDateTime } from '../../utils/dates.js'

const props = defineProps({ item: { type: Object, required: true }, allowed: { type: Function, required: true }, query: { type: Object, default: () => ({}) }, disabled: Boolean })
const emit = defineEmits(['action', 'reply', 'filter'])
const expanded = ref(false)
const long = computed(() => props.item.body.length > 280 || props.item.body.split('\n').length > 4)
</script>

<template>
  <article
    class="comment-row"
    :class="[`is-${item.status}`, { 'is-staff': item.author?.type === 'admin' }]"
    :aria-label="`دیدگاه ${item.id}`"
  >
    <header class="comment-row-heading">
      <span
        class="comment-avatar"
        :class="{ 'is-admin': item.author?.type === 'admin' }"
      ><BaseIcon
        v-if="item.author?.type === 'admin'"
        name="shield-tick"
      /><span
        v-else
        aria-hidden="true"
      >{{ [...commentAuthor(item)][0] }}</span></span>
      <div class="comment-author">
        <strong dir="auto">{{ commentAuthor(item) }}</strong><span
          v-if="item.author?.type === 'admin'"
          class="comment-admin-label"
        >{{ item.parent_id === null ? 'مدیر' : 'پاسخ مدیر' }}</span>
        <span
          v-else-if="item.author?.type === 'guest'"
          class="comment-guest-label"
        >مهمان</span>
        <button
          v-if="item.user_id !== null"
          type="button"
          class="comment-text-button comment-user-link"
          :disabled="disabled"
          @click="emit('filter', { user_id: String(item.user_id) })"
        >
          دیدگاه‌های این کاربر<BaseIcon name="arrow-left-01" />
        </button>
        <small><time :datetime="item.created_at">{{ formatApiDateTime(item.created_at) }}</time><bdi dir="ltr">#{{ item.id }}</bdi></small>
      </div>
      <CommentStatus :status="item.status" />
    </header>
    <div class="comment-content">
      <button
        type="button"
        class="comment-post-link"
        :disabled="disabled"
        :aria-label="`دیدگاه‌های اثر ${item.post?.title || item.post_id}`"
        @click="emit('filter', { post_id: String(item.post_id) })"
      >
        <BaseIcon name="video-play" /><span dir="auto">{{ item.post?.title || `اثر شماره ${item.post_id}` }}</span><BaseIcon name="arrow-left-01" />
      </button>
      <div
        v-if="item.parent_id !== null"
        class="comment-parent-context"
      >
        <BaseIcon name="messages" /><div>
          <span>در پاسخ به <RouterLink
            v-if="allowed('show')"
            :to="{ name: 'comment-edit', params: { commentId: String(item.parent_id) }, query }"
          >دیدگاه <bdi dir="ltr">#{{ item.parent_id }}</bdi></RouterLink><bdi
            v-else
            dir="ltr"
          >#{{ item.parent_id }}</bdi></span><p
            v-if="item.parent"
            dir="auto"
          >
            {{ item.parent.body }}
          </p>
        </div>
      </div>
      <span
        v-if="item.is_spoiler"
        class="comment-spoiler"
      ><BaseIcon name="eye-slash" />حاوی اسپویلر</span>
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
        <span
          v-if="item.mobo_rate !== null"
          class="comment-rating"
        ><BaseIcon name="medal-star" /><strong>{{ number(item.mobo_rate) }}</strong> از ۵</span>
        <span>{{ number(item.likes_count) }} پسند</span><span>{{ number(item.dislikes_count) }} نپسند</span>
        <span :class="{ 'has-replies': item.child_count > 0 }"><BaseIcon name="messages" />{{ number(item.child_count) }} پاسخ مستقیم</span>
      </div>
    </div>
    <footer class="comment-row-footer">
      <CommentActions
        :item="item"
        :allowed="allowed"
        :query="query"
        :disabled="disabled"
        quick-reply
        @action="(...args) => emit('action', ...args)"
        @reply="emit('reply', item)"
      />
      <BaseCopyButton
        :value="item.body"
        label="متن دیدگاه"
      />
    </footer>
  </article>
</template>
