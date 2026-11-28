<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue'
import BaseDraftDialog from '../base/BaseDraftDialog.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseSelect from '../base/BaseSelect.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import AdminPagination from '../admins/AdminPagination.vue'
import BlogConflict from './BlogConflict.vue'
import BlogCommentStatus from './BlogCommentStatus.vue'
import { useBlogCommentDialog } from '../../composables/useBlogCommentDialog.js'
import { blogCommentStatuses, blogStatusLabel } from '../../utils/blog.js'
import { formatApiDateTime } from '../../utils/dates.js'
import { toPersianDigits as num } from '../../utils/digits.js'
import '../../styles/blog.css'

const props = defineProps({ comment: { type: Object, required: true }, initialAction: { type: String, default: 'details' }, initialStatus: { type: String, default: '' } })
const emit = defineEmits(['close', 'changed', 'busy'])
const { can, subject, mode, status, reason, body, pending, errors, dirty, blocked, detail, history, conflict, latest, conflictLoading, conflictError, selectMode, loadSubject, loadHistory, inspect, resolve, submit } = useBlogCommentDialog(props.comment, props.initialAction, props.initialStatus)
const formId = useId(), form = ref(null)
const tabs = computed(() => [
  ...(can('comments.reply') && subject.value.depth < 3 ? [{ value: 'reply', label: 'پاسخ رسمی', icon: 'message-text' }] : []),
  ...(can('comments.moderate') ? [{ value: 'moderate', label: 'بررسی دیدگاه', icon: 'shield-tick' }] : []),
  ...(can('comments.show') || can('comments.history') ? [{ value: 'details', label: 'جزئیات و سابقه', icon: 'document-text' }] : []),
])
const title = computed(() => mode.value === 'reply' ? 'پاسخ به دیدگاه بلاگ' : mode.value === 'moderate' ? 'بررسی دیدگاه بلاگ' : 'جزئیات دیدگاه بلاگ')
watch(pending, value => emit('busy', value), { flush: 'sync' })
async function send() {
  if (await submit()) { emit('changed'); emit('close') }
  else { await nextTick(); form.value?.querySelector('[aria-invalid="true"]')?.focus() }
}
</script>
<template>
  <BaseDraftDialog
    open
    :pending="pending"
    :dirty="dirty"
    :title="title"
    dialog-class="comment-reply-dialog blog-comment-dialog"
    @close="emit('close')"
  >
    <div class="comment-reply-post">
      <BaseIcon name="document-text" /><div><small>گفت‌وگو دربارهٔ</small><strong>مقاله شماره {{ num(subject.post_id) }}</strong></div><RouterLink
        v-if="can('posts.show')"
        :to="`/blog/posts/${subject.post_id}`"
        class="comment-text-button"
      >
        مشاهده مقاله<BaseIcon name="arrow-left-01" />
      </RouterLink>
    </div>
    <article class="comment-reply-context">
      <header>
        <span
          class="comment-avatar"
          :class="{ 'is-admin': subject.is_staff }"
        ><BaseIcon :name="subject.is_staff ? 'shield-tick' : 'user'" /></span><div class="comment-author">
          <strong dir="auto">{{ subject.name || 'مهمان' }}</strong><small><time :datetime="subject.created_at">{{ formatApiDateTime(subject.created_at) }}</time><bdi dir="ltr">#{{ subject.id }}</bdi></small>
        </div><BlogCommentStatus :status="subject.status" />
      </header>
      <p
        class="comment-body"
        dir="auto"
      >
        {{ subject.body }}
      </p>
    </article>
    <nav
      v-if="tabs.length > 1"
      class="blog-comment-dialog-tabs"
      aria-label="عملیات دیدگاه"
    >
      <button
        v-for="tab in tabs"
        :key="tab.value"
        type="button"
        :aria-pressed="mode === tab.value"
        :disabled="pending"
        @click="selectMode(tab.value)"
      >
        <BaseIcon :name="tab.icon" />{{ tab.label }}
      </button>
    </nav>
    <BaseSkeleton
      v-if="detail.loading"
      style="height: 140px"
    />
    <BaseErrorState
      v-else-if="detail.error"
      :message="detail.error"
      :retryable="detail.status !== 403"
      @retry="loadSubject"
    />
    <BlogConflict
      v-if="conflict"
      :latest="latest"
      :loading="conflictLoading"
      :error="conflictError"
      :can-read="can('comments.show')"
      @inspect="inspect"
      @resolve="resolve"
    />
    <form
      v-if="mode === 'reply' && can('comments.reply') && subject.depth < 3"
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
          :disabled="blocked"
          :placeholder="`برای ${subject.name || 'خواننده'} پاسخ بنویسید…`"
        />
      </BaseFormField>
      <div class="comment-reply-compose-meta">
        <span><BaseIcon name="shield-tick" />با نام حساب مدیریتی شما منتشر می‌شود</span><span :class="{ 'field-error': [...body].length > 5000 }">{{ num([...body].length) }} / ۵٬۰۰۰</span>
      </div>
      <p class="comment-reply-notice">
        <BaseIcon name="info-circle" /><span>{{ subject.status !== 'approved' ? 'با ارسال پاسخ رسمی، این دیدگاه هم تأیید می‌شود و دلیل رد قبلی آن پاک می‌شود.' : 'پاسخ رسمی شما با وضعیت تأییدشده ثبت می‌شود.' }}</span>
      </p>
    </form>
    <form
      v-else-if="mode === 'moderate' && can('comments.moderate')"
      :id="formId"
      ref="form"
      class="comment-reply-form"
      novalidate
      @submit.prevent="send"
    >
      <BaseFormField
        v-slot="{ control }"
        label="وضعیت دیدگاه"
        :error="errors.status"
        required
      >
        <BaseSelect
          v-bind="control"
          v-model="status"
          :options="blogCommentStatuses"
          :disabled="blocked"
        />
      </BaseFormField>
      <template v-if="['rejected', 'spam'].includes(status)">
        <BaseFormField
          v-slot="{ control }"
          label="دلیل بررسی · اختیاری"
          :error="errors.rejection_reason"
        >
          <textarea
            v-bind="control"
            v-model="reason"
            rows="4"
            dir="auto"
            :disabled="blocked"
            placeholder="دلیل رد یا هرزنامه بودن دیدگاه را بنویسید…"
          />
        </BaseFormField>
        <p class="comment-help">
          این دلیل در پیگیری خصوصی به صاحب حساب نویسنده نمایش داده می‌شود.
        </p>
      </template>
      <p
        v-else
        class="comment-reply-notice"
      >
        <BaseIcon name="info-circle" /><span>{{ status === 'approved' ? 'دیدگاه پس از تأیید برای خوانندگان قابل نمایش می‌شود.' : 'دیدگاه برای بررسی دوباره به فهرست انتظار بازمی‌گردد.' }}</span>
      </p>
    </form>
    <section
      v-else-if="mode === 'details'"
      class="blog-comment-details"
    >
      <dl>
        <div>
          <dt>نویسنده</dt><dd dir="auto">
            {{ subject.name || 'مهمان' }}{{ subject.is_staff ? ' · تیم پشتیبانی' : '' }}
          </dd>
        </div><div v-if="subject.email">
          <dt>ایمیل مهمان</dt><dd><bdi dir="ltr">{{ subject.email }}</bdi></dd>
        </div><div><dt>سطح گفتگو</dt><dd>{{ num(subject.depth) }} از ۳</dd></div><div v-if="subject.parent_id">
          <dt>دیدگاه والد</dt><dd><bdi dir="ltr">#{{ subject.parent_id }}</bdi></dd>
        </div><div
          v-if="subject.rejection_reason"
          class="blog-comment-detail-reason"
        >
          <dt>دلیل بررسی</dt><dd dir="auto">
            {{ subject.rejection_reason }}
          </dd>
        </div>
      </dl>
      <section
        v-if="can('comments.history')"
        class="blog-comment-history"
        aria-label="سابقه رسیدگی"
        :aria-busy="history.loading"
      >
        <h3><BaseIcon name="clock" />سابقه رسیدگی</h3>
        <div
          v-if="history.loading"
          class="blog-comment-history-list"
        >
          <BaseSkeleton
            v-for="n in 3"
            :key="n"
            style="height: 75px"
          />
        </div>
        <BaseErrorState
          v-else-if="history.error"
          :message="history.error"
          :retryable="history.status !== 403"
          @retry="loadHistory()"
        />
        <BaseEmptyState
          v-else-if="!history.data?.length"
          icon="clock"
          title="هنوز سابقه‌ای ثبت نشده است"
          description="نتیجه بررسی و پاسخ‌های رسمی در این بخش ثبت می‌شوند."
        />
        <template v-else>
          <ol class="blog-comment-history-list">
            <li
              v-for="event in history.data"
              :key="event.id"
            >
              <span class="blog-comment-history-icon"><BaseIcon :name="event.event === 'blog.comments.replied' ? 'message-text' : 'shield-tick'" /></span><div>
                <strong>{{ event.event === 'blog.comments.replied' ? 'ثبت پاسخ رسمی' : 'تغییر وضعیت دیدگاه' }}</strong><p v-if="event.changes.before">
                  {{ blogStatusLabel(event.changes.before) }} ← {{ blogStatusLabel(event.changes.after) }}
                </p><small><time :datetime="event.created_at">{{ formatApiDateTime(event.created_at) }}</time><span v-if="event.actor_admin_id"> · مدیر {{ num(event.actor_admin_id) }}</span></small>
              </div>
            </li>
          </ol><AdminPagination
            v-if="history.meta?.total"
            :meta="history.meta"
            :disabled="history.loading || pending"
            label="صفحه‌بندی سابقه رسیدگی"
            @page="loadHistory"
          />
        </template>
      </section>
    </section>
    <div
      v-if="Object.keys(errors).some(key => !['body', 'status', 'rejection_reason'].includes(key))"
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
    <template #footer="{ close }">
      <span class="comment-reply-shortcut">{{ mode === 'reply' ? 'ارسال با' : 'دیدگاه بلاگ' }} <bdi dir="ltr">{{ mode === 'reply' ? 'Ctrl + Enter' : `#${subject.id}` }}</bdi></span>
      <div class="comment-reply-buttons">
        <BaseButton
          variant="secondary"
          :disabled="pending"
          @click="close"
        >
          {{ mode === 'details' ? 'بستن' : 'انصراف' }}
        </BaseButton><BaseButton
          v-if="mode !== 'details' && (mode === 'moderate' || subject.depth < 3)"
          type="submit"
          :form="formId"
          :disabled="blocked || (mode === 'reply' && (!body.trim() || [...body].length > 5000))"
        >
          <BaseIcon :name="mode === 'reply' ? 'message-text' : 'shield-tick'" />{{ pending ? 'در حال ثبت…' : mode === 'reply' ? subject.status !== 'approved' ? 'ارسال پاسخ و تأیید دیدگاه' : 'ارسال پاسخ' : 'ثبت نتیجه بررسی' }}
        </BaseButton>
      </div>
    </template>
  </BaseDraftDialog>
</template>
