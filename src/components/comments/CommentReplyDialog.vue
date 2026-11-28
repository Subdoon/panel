<script setup>
import { nextTick, ref, useId } from 'vue'
import BaseDraftDialog from '../base/BaseDraftDialog.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseCheckbox from '../base/BaseCheckbox.vue'
import CommentStatus from './CommentStatus.vue'
import { useCommentReply } from '../../composables/useCommentReply.js'
import { commentAuthor, commentNumber as number } from '../../utils/comments.js'
import { formatApiDateTime } from '../../utils/dates.js'

const emit = defineEmits(['sent'])
const { parent, body, isSpoiler, pending, errors, dirty, open, close, submit } = useCommentReply()
const formId = useId(), form = ref(null)
async function send() {
  if (await submit()) emit('sent')
  else { await nextTick(); form.value?.querySelector('[aria-invalid="true"]')?.focus() }
}
defineExpose({ open })
</script>

<template>
  <BaseDraftDialog
    :open="Boolean(parent)"
    :pending="pending"
    :dirty="dirty"
    title="پاسخ به دیدگاه"
    dialog-class="comment-reply-dialog"
    @close="close"
  >
    <template v-if="parent">
      <div class="comment-reply-post">
        <BaseIcon name="video-play" /><div><small>گفت‌وگو دربارهٔ</small><strong dir="auto">{{ parent.post?.title || `اثر شماره ${parent.post_id}` }}</strong></div>
      </div>
      <article class="comment-reply-context">
        <header>
          <span class="comment-avatar"><BaseIcon :name="parent.author?.type === 'admin' ? 'shield-tick' : 'user'" /></span>
          <div class="comment-author">
            <strong dir="auto">{{ commentAuthor(parent) }}</strong><small><time :datetime="parent.created_at">{{ formatApiDateTime(parent.created_at) }}</time><bdi dir="ltr">#{{ parent.id }}</bdi></small>
          </div>
          <CommentStatus :status="parent.status" />
        </header>
        <span
          v-if="parent.is_spoiler"
          class="comment-spoiler"
        ><BaseIcon name="eye-slash" />حاوی اسپویلر</span>
        <p
          class="comment-body"
          dir="auto"
        >
          {{ parent.body }}
        </p>
      </article>
      <form
        :id="formId"
        ref="form"
        class="comment-reply-form"
        novalidate
        @submit.prevent="send"
        @keydown.ctrl.enter.prevent="!$event.isComposing && send()"
        @keydown.meta.enter.prevent="!$event.isComposing && send()"
      >
        <BaseFormField
          v-slot="{ control }"
          label="پاسخ شما"
          :error="errors.body"
          required
        >
          <textarea
            v-bind="control"
            v-model="body"
            rows="6"
            dir="auto"
            autofocus
            :disabled="pending"
            :placeholder="`برای ${commentAuthor(parent)} پاسخ بنویسید…`"
          />
        </BaseFormField>
        <div class="comment-reply-compose-meta">
          <span><BaseIcon name="shield-tick" />با نام حساب مدیریتی شما منتشر می‌شود</span>
          <span :class="{ 'field-error': [...body].length > 5000 }">{{ number([...body].length) }} / ۵٬۰۰۰</span>
        </div>
        <BaseCheckbox
          v-model="isSpoiler"
          :disabled="pending"
        >
          پاسخ من حاوی اسپویلر است
        </BaseCheckbox>
        <div
          v-if="Object.keys(errors).some(key => key !== 'body')"
          class="comment-form-errors"
          role="alert"
        >
          <p
            v-for="(error, key) in errors"
            :key="key"
          >
            {{ [error].flat().join(' ') }}
          </p>
        </div>
        <p class="comment-reply-notice">
          <BaseIcon name="info-circle" />
          <span>{{ parent.status !== 'approved' ? 'با ارسال پاسخ، این دیدگاه هم تأیید و برای کاربران نمایش داده می‌شود. ' : '' }}پاسخ بلافاصله منتشر می‌شود.<template v-if="parent.user_id !== null"> اعلان پاسخ برای نویسنده در صف ارسال ایمیل قرار می‌گیرد.</template></span>
        </p>
      </form>
    </template>
    <template #footer="{ close: requestClose }">
      <span class="comment-reply-shortcut">ارسال با <bdi dir="ltr">Ctrl + Enter</bdi></span>
      <div class="comment-reply-buttons">
        <BaseButton
          variant="secondary"
          :disabled="pending"
          @click="requestClose"
        >
          انصراف
        </BaseButton>
        <BaseButton
          type="submit"
          :form="formId"
          :disabled="pending || !body.trim() || [...body].length > 5000"
        >
          <BaseIcon name="message-text" />{{ pending ? 'در حال ارسال…' : parent?.status !== 'approved' ? 'ارسال پاسخ و تأیید دیدگاه' : 'ارسال پاسخ' }}
        </BaseButton>
      </div>
    </template>
  </BaseDraftDialog>
</template>
