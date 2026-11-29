<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseFormField from '../components/base/BaseFormField.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseCheckbox from '../components/base/BaseCheckbox.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import CommentPostField from '../components/comments/CommentPostField.vue'
import CommentParentPreview from '../components/comments/CommentParentPreview.vue'
import CommentStatus from '../components/comments/CommentStatus.vue'
import CommentActions from '../components/comments/CommentActions.vue'
import CommentActionDialog from '../components/comments/CommentActionDialog.vue'
import CommentReplyDialog from '../components/comments/CommentReplyDialog.vue'
import CommentsSkeleton from '../components/comments/CommentsSkeleton.vue'
import { useCommentEditor } from '../composables/useCommentEditor.js'
import { useCommentModeration } from '../composables/useCommentModeration.js'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { commentStatuses, commentRatings, commentNumber as number, commentAuthor, commentId } from '../utils/comments.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/comments.css'

const route = useRoute(), router = useRouter()
const { original, replyParent, draft, state, pending, commentIdValue, dirty, canSave, returnQuery, allowed, load, save } = useCommentEditor(route, router)
usePageLoading(() => state.loading)
const form = ref(null), deleted = ref(false), replyDialog = ref(null)
const locked = computed(() => Boolean(commentId(draft.value.parent_id)) && (!original.value || original.value.admin_id !== null))
watch(locked, value => { if (value && canSave.value) draft.value.status = 'approved' })
const moderation = useCommentModeration(allowed, async action => {
  if (action === 'delete') { deleted.value = true; state.ready = false; if (allowed('list')) await router.push({ name: 'comments', query: returnQuery.value }) }
  else await load()
}, () => allowed('show') && state.ready && !dirty.value && !pending.value)
const { target, pending: moderating, requestAction, cancel, confirm } = moderation
const busy = computed(() => pending.value || moderating.value)
const { leaveOpen, resolveLeave } = useDraftGuard(dirty, busy)
const title = computed(() => original.value ? canSave.value ? 'ویرایش و جزئیات دیدگاه' : 'جزئیات دیدگاه' : draft.value.parent_id ? 'پاسخ به دیدگاه' : 'ثبت دیدگاه مدیر')
const replyContext = computed(() => !original.value && replyParent.value && String(replyParent.value.id) === commentId(draft.value.parent_id) ? replyParent.value : null)
const knownPost = computed(() => original.value?.post || replyParent.value?.post || null)
const fieldError = key => [state.errors[key] || ''].flat().join(' ')
const hasErrors = computed(() => Object.keys(state.errors).length > 0)
async function submit() {
  if (busy.value) return
  if (!await save()) { await nextTick(); const invalid = form.value?.querySelector('[aria-invalid="true"]'); invalid?.focus(); invalid?.scrollIntoView({ block: 'center' }) }
}
</script>
<template>
  <div class="comment-editor">
    <nav
      class="management-breadcrumb"
      aria-label="مسیر صفحه"
    >
      <RouterLink
        v-if="allowed('list')"
        :to="{ name: 'comments', query: returnQuery }"
      >
        <BaseIcon name="arrow-right-01" />دیدگاه‌ها
      </RouterLink><span v-if="allowed('list')">/</span><span>{{ title }}</span>
    </nav>
    <CommentsSkeleton
      v-if="state.loading"
      editor
    />
    <BaseErrorState
      v-else-if="state.error"
      :message="state.error"
      :retryable="![403, 404].includes(state.status)"
      @retry="load"
    />
    <BaseCard
      v-else-if="deleted"
      class="comment-section"
    >
      <h2>دیدگاه حذف شد</h2><p class="comment-help">
        دیدگاه و تمام پاسخ‌های زیرمجموعه آن حذف شدند.
      </p>
    </BaseCard>
    <template v-else-if="state.ready">
      <header class="comment-editor-heading">
        <div><span class="management-eyebrow">{{ original ? `دیدگاه شماره ${commentIdValue}` : 'با نام حساب مدیریتی شما ثبت می‌شود' }}</span><h2>{{ title }}</h2><p>{{ original ? 'متن دیدگاه و وضعیت نمایش آن را مدیریت کنید.' : replyContext ? `در پاسخ به ${commentAuthor(replyContext)} دربارهٔ ${replyContext.post?.title || 'اثر انتخاب‌شده'}` : 'اثر مرتبط را انتخاب کنید و دیدگاه خود را بنویسید.' }}</p></div><CommentStatus
          v-if="original"
          :status="original.status"
        />
      </header>
      <BaseCard
        v-if="original"
        class="comment-quick-actions"
      >
        <div><strong>عملیات سریع</strong><small>{{ dirty ? 'برای انجام عملیات، ابتدا تغییرات فرم را ذخیره کنید.' : 'تغییر وضعیت، پاسخ‌گویی و حذف دیدگاه' }}</small></div><CommentActions
          :item="original"
          :allowed="allowed"
          :query="returnQuery"
          :disabled="busy || dirty"
          detail
          quick-reply
          @action="requestAction"
          @reply="replyDialog?.open(original)"
        />
      </BaseCard>
      <form
        ref="form"
        novalidate
        :aria-busy="busy"
        @submit.prevent="submit"
      >
        <p
          v-if="!canSave"
          class="comment-notice"
        >
          <BaseIcon name="lock" />اطلاعات این فرم برای شما فقط قابل مشاهده است.
        </p>
        <div
          v-if="hasErrors"
          class="comment-form-errors"
          role="alert"
        >
          <strong>ذخیره انجام نشد؛ فیلدهای مشخص‌شده را بررسی کنید.</strong><p
            v-for="(error, key) in state.errors"
            :key="key"
          >
            {{ [error].flat().join(' ') }}
          </p>
        </div>
        <div class="comment-editor-grid">
          <div class="comment-editor-main">
            <BaseCard class="comment-section">
              <header class="comment-section-heading">
                <BaseIcon name="message-text" /><div><h3>{{ replyContext ? 'پاسخ شما' : 'متن دیدگاه' }}</h3><p>{{ replyContext ? 'دیدگاه مخاطب را بخوانید و پاسخ خود را بنویسید.' : 'اثر مرتبط و متن قابل نمایش به مخاطبان' }}</p></div>
              </header>
              <article
                v-if="replyContext"
                class="comment-reply-context"
              >
                <header>
                  <span class="comment-avatar"><BaseIcon name="user" /></span><div class="comment-author">
                    <strong dir="auto">{{ commentAuthor(replyContext) }}</strong><small><time :datetime="replyContext.created_at">{{ formatApiDateTime(replyContext.created_at) }}</time></small>
                  </div><CommentStatus :status="replyContext.status" />
                </header>
                <p
                  class="comment-body"
                  dir="auto"
                >
                  {{ replyContext.body }}
                </p>
              </article>
              <p
                v-if="!original && commentId(draft.parent_id)"
                class="comment-reply-notice"
              >
                <BaseIcon name="info-circle" /><span>با ثبت پاسخ، دیدگاه والد هم تأیید می‌شود. پاسخ بلافاصله منتشر می‌شود و نویسندهٔ عضو سایت از طریق ایمیل باخبر می‌شود.</span>
              </p>
              <BaseFormField
                v-slot="{ control }"
                label="فیلم یا سریال"
                :error="state.errors.post_id"
                required
                :hint="original || replyContext ? 'این دیدگاه به اثر انتخاب‌شده تعلق دارد.' : 'در عنوان آثار جست‌وجو کنید یا شناسه را دستی وارد کنید.'"
              >
                <CommentPostField
                  v-bind="control"
                  v-model="draft.post_id"
                  :known="knownPost"
                  :disabled="busy || !canSave || Boolean(original || replyContext)"
                />
              </BaseFormField>
              <BaseFormField
                v-slot="{ control }"
                :label="replyContext ? 'متن پاسخ' : 'متن دیدگاه'"
                :error="state.errors.body"
                hint="متن نظر یا پاسخ؛ حداکثر ۵۰۰۰ نویسه."
                required
              >
                <textarea
                  v-bind="control"
                  v-model="draft.body"
                  rows="9"
                  dir="auto"
                  :disabled="busy || !canSave"
                  placeholder="متن نظر یا پاسخ را بنویسید…"
                />
              </BaseFormField>
              <div
                class="comment-character-count"
                :class="{ 'field-error': [...draft.body].length > 5000 }"
              >
                <span>{{ number([...draft.body].length) }} از ۵٬۰۰۰ نویسه</span><BaseCopyButton
                  :value="draft.body"
                  label="متن دیدگاه"
                />
              </div>
              <BaseCheckbox
                v-model="draft.is_spoiler"
                :disabled="busy || !canSave"
                :aria-invalid="Boolean(state.errors.is_spoiler)"
              >
                <span>این نظر داستان را لو می‌دهد</span><small class="comment-checkbox-hint">برای نمایش هشدار اسپویلر به کاربران</small>
              </BaseCheckbox><p
                v-if="state.errors.is_spoiler"
                class="field-error"
              >
                {{ fieldError('is_spoiler') }}
              </p>
            </BaseCard>
            <details
              class="base-card comment-connection-settings"
              :open="Boolean(state.errors.parent_id)"
            >
              <summary><BaseIcon name="messages" /><span>تنظیمات ارتباط با گفت‌وگو<small>{{ draft.parent_id ? `پاسخ به دیدگاه شماره ${draft.parent_id}` : 'دیدگاه مستقل؛ بدون والد' }}</small></span><BaseIcon name="arrow-down-01" /></summary>
              <div class="comment-section">
                <BaseFormField
                  v-slot="{ control }"
                  label="شناسه دیدگاه والد"
                  :error="state.errors.parent_id"
                  hint="والد باید مربوط به همین اثر باشد و از پاسخ‌های زیرمجموعهٔ این دیدگاه انتخاب نشود."
                >
                  <input
                    v-bind="control"
                    v-model="draft.parent_id"
                    inputmode="numeric"
                    dir="ltr"
                    :disabled="busy || !canSave"
                    placeholder="اختیاری"
                  />
                </BaseFormField>
                <CommentParentPreview
                  :parent-id="draft.parent_id"
                  :post-id="draft.post_id"
                  :self-id="commentIdValue"
                />
              </div>
            </details>
          </div>
          <div class="comment-editor-aside">
            <BaseCard class="comment-section">
              <header class="comment-section-heading">
                <BaseIcon name="shield-tick" /><div><h3>وضعیت و امتیاز</h3><p>کنترل نمایش عمومی نظر</p></div>
              </header>
              <BaseFormField
                v-slot="{ control }"
                label="وضعیت انتشار"
                :error="state.errors.status"
                :hint="locked ? 'پاسخ مدیر باید همیشه تأییدشده باشد.' : 'فقط دیدگاه تأییدشده در سایت نمایش داده می‌شود.'"
              >
                <BaseSelect
                  v-bind="control"
                  v-model="draft.status"
                  :options="locked ? commentStatuses.filter(option => option.value === 'approved') : commentStatuses"
                  :disabled="busy || !canSave || locked"
                />
              </BaseFormField>
              <BaseFormField
                v-slot="{ control }"
                label="امتیاز به اثر"
                :error="state.errors.mobo_rate"
                hint="امتیاز نظر تأییدشده در محاسبه امتیاز اثر نقش دارد."
              >
                <BaseSelect
                  v-bind="control"
                  v-model="draft.mobo_rate"
                  :options="commentRatings"
                  :disabled="busy || !canSave"
                />
              </BaseFormField>
              <p class="comment-help">
                اگر نویسنده عضو سایت باشد، تأیید یا رد دیدگاه از طریق ایمیل به او اطلاع داده می‌شود.
              </p>
            </BaseCard>
            <BaseCard
              v-if="original"
              class="comment-section comment-record"
            >
              <h3>اطلاعات دیدگاه</h3><dl>
                <div>
                  <dt>نویسنده</dt><dd dir="auto">
                    {{ commentAuthor(original) }}<span
                      v-if="original.author?.type === 'admin'"
                      class="comment-admin-label"
                    >مدیر</span>
                  </dd>
                </div><div v-if="original.author?.email">
                  <dt>ایمیل</dt><dd>
                    <bdi dir="ltr">{{ original.author.email }}</bdi><BaseCopyButton
                      :value="original.author.email"
                      label="ایمیل نویسنده"
                    />
                  </dd>
                </div><div><dt>شناسه نویسنده</dt><dd><bdi dir="ltr">{{ original.user_id ?? original.admin_id ?? '—' }}</bdi></dd></div><div><dt>ثبت</dt><dd><time :datetime="original.created_at">{{ formatApiDateTime(original.created_at) }}</time></dd></div><div><dt>آخرین ویرایش</dt><dd><time :datetime="original.updated_at">{{ formatApiDateTime(original.updated_at) }}</time></dd></div><div><dt>پاسخ مستقیم</dt><dd>{{ number(original.child_count) }}</dd></div><div><dt>پسند / نپسند</dt><dd>{{ number(original.likes_count) }} / {{ number(original.dislikes_count) }}</dd></div>
              </dl>
              <RouterLink
                v-if="allowed('list')"
                class="comment-related-link"
                :to="{ name: 'comments', query: { post_id: String(original.post_id) } }"
              >
                <BaseIcon name="video-play" />همه دیدگاه‌های این اثر
              </RouterLink><RouterLink
                v-if="allowed('list') && original.user_id !== null"
                class="comment-related-link"
                :to="{ name: 'comments', query: { user_id: String(original.user_id) } }"
              >
                <BaseIcon name="user" />همه دیدگاه‌های این کاربر
              </RouterLink>
            </BaseCard>
          </div>
        </div>
        <footer class="comment-save-bar">
          <span role="status"><BaseIcon :name="dirty ? 'edit' : 'tick-circle'" />{{ busy ? 'در حال انجام عملیات…' : dirty ? 'تغییرات ذخیره‌نشده دارید' : original ? 'اطلاعات دیدگاه ذخیره شده است' : 'دیدگاه هنوز ثبت نشده است' }}</span><div>
            <RouterLink
              v-if="allowed('list')"
              :to="{ name: 'comments', query: returnQuery }"
              class="base-button base-button--secondary"
              :aria-disabled="busy || undefined"
              @click="busy && $event.preventDefault()"
            >
              بازگشت به فهرست
            </RouterLink><BaseButton
              v-if="canSave"
              type="submit"
              :disabled="busy || Boolean(original) && !dirty"
            >
              <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : original ? 'ذخیره تغییرات' : draft.parent_id ? 'ثبت پاسخ و تأیید والد' : 'ثبت دیدگاه' }}
            </BaseButton>
          </div>
        </footer>
      </form>
    </template>
    <CommentActionDialog
      :target="target"
      :pending="moderating"
      @cancel="cancel"
      @confirm="confirm"
    />
    <CommentReplyDialog
      ref="replyDialog"
      @sent="load"
    />
    <BaseConfirmDialog
      :open="leaveOpen"
      title="تغییرات ذخیره نشده‌اند"
      description="با خروج از این صفحه، تغییرات ذخیره‌نشده از دست می‌روند."
      confirm-label="خروج بدون ذخیره"
      cancel-label="ادامه ویرایش"
      danger
      @cancel="resolveLeave(false)"
      @confirm="resolveLeave(true)"
    />
  </div>
</template>
