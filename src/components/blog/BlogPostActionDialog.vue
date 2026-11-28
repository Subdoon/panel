<script setup>
import { computed, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseDateTimePicker from '../base/BaseDateTimePicker.vue'
import BlogDialog from './BlogDialog.vue'
import BlogConflict from './BlogConflict.vue'
import BlogRichContent from './BlogRichContent.vue'
import { changeBlogPost, getBlog } from '../../services/blog.js'
import { useBlogAccess } from '../../composables/useBlog.js'
import { toast } from '../../services/toast.js'
import { isBlogVersionConflict } from '../../utils/blog.js'
import { tehranDateToApi, tehranDateToPicker } from '../../utils/tehranDateTime.js'
const props = defineProps({ post: { type: Object, required: true }, action: { type: String, required: true }, revision: { type: Object, default: null } })
const emit = defineEmits(['close', 'changed', 'busy'])
const can = useBlogAccess(), dialog = ref(null), subject = ref(props.post), pending = ref(false), errors = ref({}), conflict = ref(false), latest = ref(null), conflictLoading = ref(false), conflictError = ref('')
const scheduled = ref(''), timed = ref(false), commentsOpen = ref(props.post.comments_open), reviewDue = ref(tehranDateToPicker(props.post.review_due_at))
const title = computed(() => ({ publish: 'انتشار مقاله', archive: 'بایگانی مقاله', settings: 'تنظیمات مقاله', restore: 'بازیابی نسخه', 'review-completed': 'ثبت انجام بازبینی' }[props.action]))
const permission = computed(() => props.action === 'review-completed' ? 'reminders.resolve' : `posts.${props.action}`)
async function inspect() {
  conflictLoading.value = true; conflictError.value = ''
  try { latest.value = await getBlog('posts', props.post.id) }
  catch (cause) { conflictError.value = cause.message }
  finally { conflictLoading.value = false }
}
function resolve(keepMine) {
  if (!latest.value) return
  subject.value = latest.value
  if (!keepMine) { commentsOpen.value = latest.value.comments_open; reviewDue.value = tehranDateToPicker(latest.value.review_due_at); scheduled.value = ''; timed.value = false }
  latest.value = null; conflict.value = false
}
async function submit() {
  if (pending.value || conflict.value || !can(permission.value)) return
  errors.value = {}
  const values = { lock_version: subject.value.lock_version }
  try {
    if (props.action === 'publish') {
      values.scheduled_at = timed.value ? tehranDateToApi(scheduled.value) : null
      if (timed.value && (!values.scheduled_at || Date.parse(values.scheduled_at) <= Date.now())) { errors.value.scheduled_at = ['زمان انتشار باید در آینده باشد.']; return }
    }
    if (props.action === 'settings') { values.comments_open = commentsOpen.value; values.review_due_at = tehranDateToApi(reviewDue.value) }
    if (props.action === 'restore') values.revision_id = props.revision.id
  } catch (cause) { errors.value.date = [cause.message]; return }
  pending.value = true; emit('busy', true)
  let result = null
  try {
    result = await changeBlogPost(props.post.id, props.action, values)
    toast.success(props.action === 'publish' ? (result.status === 'scheduled' ? 'انتشار مقاله زمان‌بندی شد.' : 'مقاله منتشر شد.') : props.action === 'restore' ? 'نسخهٔ انتخابی در پیش‌نویس بازیابی شد.' : 'تغییرات مقاله ثبت شد.')
  } catch (cause) { errors.value = cause.errors || {}; conflict.value = isBlogVersionConflict(cause); toast.apiError(cause, 'عملیات مقاله انجام نشد.') }
  finally { pending.value = false; emit('busy', false) }
  if (result) { dialog.value.close(); emit('changed', result) }
}
</script>
<template>
  <BlogDialog
    ref="dialog"
    :title="title"
    :pending="pending"
    :wide="action === 'restore'"
    @close="$emit('close')"
  >
    <strong>{{ post.title }}</strong>
    <template v-if="action === 'publish'">
      <p class="blog-muted">
        نسخهٔ ذخیره‌شدهٔ فعلی منتشر می‌شود. تصویر اصلی و بندانگشتی سالم الزامی‌اند؛ اگر بندانگشتی جدا انتخاب نشده باشد از همان تصویر اصلی استفاده می‌شود. پیوندهای فیلم و سریال نیز هنگام انتشار دوباره بررسی می‌شوند. در زمان‌بندی، یک نسخهٔ ثابت برای موعد انتخابی نگهداری می‌شود.
      </p><label class="blog-checkbox"><input
        v-model="timed"
        type="checkbox"
        :disabled="pending"
      />انتشار در زمان مشخص</label><BaseDateTimePicker
        v-if="timed"
        v-model="scheduled"
        mode="datetime"
        label="تاریخ و ساعت انتشار"
        hint="به وقت تهران"
        :disabled="pending"
      />
    </template>
    <template v-if="action === 'archive'">
      <p class="blog-notice blog-notice--warning">
        مقاله از نمایش عمومی خارج می‌شود و زمان‌بندی انتشار آن لغو خواهد شد. نسخه‌های مقاله حفظ می‌شوند.
      </p>
    </template>
    <template v-if="action === 'settings'">
      <label class="blog-checkbox"><input
        v-model="commentsOpen"
        type="checkbox"
        :disabled="pending"
      />دریافت دیدگاه تازه باز باشد</label><BaseDateTimePicker
        v-model="reviewDue"
        mode="datetime"
        label="موعد بازبینی"
        hint="به وقت تهران؛ خالی‌کردن تاریخ، موعد را حذف می‌کند."
        :disabled="pending"
      />
    </template>
    <template v-if="action === 'restore' && revision">
      <p class="blog-notice">
        نسخهٔ انتخابی جای پیش‌نویس فعلی را می‌گیرد. نسخهٔ عمومی و نسخهٔ زمان‌بندی‌شده تغییر نمی‌کنند.
      </p><h3>{{ revision.document.title }}</h3><BlogRichContent :html="revision.document.body_html" />
    </template>
    <p
      v-if="action === 'review-completed'"
      class="blog-notice"
    >
      یادآوری‌های باز این مقاله بسته می‌شوند و موعد بازبینی آن پاک می‌شود.
    </p>
    <BlogConflict
      v-if="conflict"
      :latest="latest"
      :loading="conflictLoading"
      :error="conflictError"
      :can-read="can('posts.show')"
      @inspect="inspect"
      @resolve="resolve"
    />
    <p
      v-for="(messages, key) in errors"
      :key="key"
      class="blog-field-error"
      role="alert"
    >
      {{ messages.join(' ') }}
    </p>
    <BaseButton
      :disabled="pending || conflict || !can(permission)"
      @click="submit"
    >
      {{ pending ? 'در حال ثبت…' : action === 'publish' && timed ? 'تأیید زمان‌بندی انتشار' : `تأیید ${title}` }}
    </BaseButton>
  </BlogDialog>
</template>
