<script setup>
import { computed, nextTick, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseFormField from '../components/base/BaseFormField.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseRichTextEditor from '../components/base/BaseRichTextEditor.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import PageFooterTargets from '../components/page-footers/PageFooterTargets.vue'
import PageFooterEditorSkeleton from '../components/page-footers/PageFooterEditorSkeleton.vue'
import { usePageFooterEditor } from '../composables/usePageFooterEditor.js'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { footerStatuses, footerNumber } from '../utils/pageFooters.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/page-footers.css'

const { original, draft, state, pending, routeId, footerId, dirty, canSave, returnQuery, allowed, load, save } = usePageFooterEditor(useRoute(), useRouter())
const { leaveOpen, resolveLeave } = useDraftGuard(dirty, pending)
const form = ref(null)
const title = computed(() => footerId.value ? canSave.value ? 'ویرایش پاورقی' : 'جزئیات پاورقی' : 'پاورقی جدید')
const disabled = computed(() => pending.value || !canSave.value)
usePageLoading(() => state.loading)
function clearTargetErrors() { state.errors = Object.fromEntries(Object.entries(state.errors).filter(([key]) => !key.startsWith('targets'))) }
async function submit() {
  if (await save()) return
  await nextTick()
  const invalid = form.value?.querySelector('[aria-invalid="true"]:is(input, textarea, button)') || (state.errors.content && form.value?.querySelector('[contenteditable="true"]')) || form.value?.querySelector('[role="alert"]')
  invalid?.scrollIntoView({ block: 'center', behavior: 'instant' }); invalid?.focus({ preventScroll: true })
}
</script>
<template>
  <div class="footer-editor">
    <nav
      class="management-breadcrumb"
      aria-label="مسیر صفحه"
    >
      <RouterLink
        v-if="allowed('list')"
        :to="{ name: 'page-footers', query: returnQuery }"
      >
        <BaseIcon name="arrow-right-01" />پاورقی‌ها
      </RouterLink><span v-if="allowed('list')">/</span><span>{{ title }}</span>
    </nav>
    <PageFooterEditorSkeleton
      v-if="state.loading"
      :breadcrumb="false"
    />
    <BaseErrorState
      v-else-if="state.error"
      :message="state.error"
      :retryable="![403, 404].includes(state.status)"
      @retry="load"
    />
    <form
      v-else-if="state.ready"
      ref="form"
      class="footer-editor-form"
      novalidate
      :aria-busy="pending"
      @submit.prevent="submit"
    >
      <header class="footer-editor-heading">
        <h2>{{ title }}<span v-if="original"> · {{ original.title }}</span></h2><span
          class="footer-status"
          :class="{ 'is-published': draft.status === 'published' }"
        >{{ draft.status === 'published' ? 'منتشرشده' : 'پیش‌نویس' }}</span>
      </header>
      <p
        v-if="!canSave"
        class="footer-notice"
      >
        <BaseIcon name="lock" />این پاورقی برای شما فقط قابل مشاهده است.
      </p>
      <p
        v-if="state.errors.form"
        class="field-error"
        role="alert"
        tabindex="-1"
      >
        {{ [state.errors.form].flat().join(' ') }}
      </p>
      <nav
        class="footer-section-nav"
        aria-label="بخش‌های فرم"
      >
        <a href="#footer-identity">مشخصات</a><a href="#footer-content">متن پاورقی</a><a href="#footer-targets">محل نمایش</a><a href="#footer-publication">تنظیمات نمایش</a>
      </nav>
      <div class="footer-editor-grid">
        <div class="footer-editor-main">
          <BaseCard
            id="footer-identity"
            class="footer-form-section"
          >
            <header><BaseIcon name="document-text" /><h3>مشخصات پاورقی</h3></header>
            <fieldset
              class="footer-fields"
              :disabled="disabled"
            >
              <BaseFormField
                v-slot="{ control }"
                label="عنوان پاورقی"
                :error="state.errors.title"
                required
              >
                <input
                  v-bind="control"
                  v-model="draft.title"
                  maxlength="255"
                  placeholder="مثلاً راهنمای دانلود زیرنویس"
                  autocomplete="off"
                />
              </BaseFormField>
              <BaseFormField
                v-slot="{ control }"
                label="توضیح کوتاه"
                :error="state.errors.description"
                hint="اختیاری؛ حداکثر ۵۰۰ نویسه برای معرفی و جست‌وجوی پاورقی."
              >
                <textarea
                  v-bind="control"
                  v-model="draft.description"
                  rows="3"
                  maxlength="500"
                  placeholder="این پاورقی دربارهٔ چیست؟"
                />
              </BaseFormField>
            </fieldset>
          </BaseCard>
          <BaseCard
            id="footer-content"
            class="footer-form-section"
          >
            <header><BaseIcon name="edit" /><h3>متن پاورقی <span class="footer-required">*</span></h3></header>
            <BaseRichTextEditor
              v-model="draft.content"
              profile="landing"
              label="متن پاورقی"
              :disabled="disabled"
              allow-h1
            />
            <p
              v-if="state.errors.content"
              class="field-error"
              role="alert"
            >
              {{ [state.errors.content].flat().join(' ') }}
            </p>
          </BaseCard>
          <BaseCard
            id="footer-targets"
            class="footer-form-section"
          >
            <header><BaseIcon name="link" /><h3>محل نمایش پاورقی</h3></header>
            <PageFooterTargets
              v-model="draft.targets"
              :disabled="disabled"
              :errors="state.errors"
              @change="clearTargetErrors"
            />
          </BaseCard>
        </div>
        <aside class="footer-editor-aside">
          <BaseCard
            id="footer-publication"
            class="footer-form-section"
          >
            <header><BaseIcon name="setting-2" /><div><h3>تنظیمات نمایش</h3><p>انتشار و ترتیب قرار گرفتن در صفحه</p></div></header>
            <fieldset
              class="footer-fields"
              :disabled="disabled"
            >
              <BaseFormField
                v-slot="{ control }"
                label="وضعیت انتشار"
                :error="state.errors.status"
                :hint="draft.status === 'published' ? 'پس از ذخیره، در مسیرهای انتخاب‌شده نمایش داده می‌شود.' : 'پیش‌نویس در سایت نمایش داده نمی‌شود.'"
              >
                <BaseSelect
                  v-bind="control"
                  v-model="draft.status"
                  :options="footerStatuses"
                  :disabled="disabled"
                />
              </BaseFormField>
              <BaseFormField
                v-slot="{ control }"
                label="ترتیب نمایش"
                :error="state.errors.sort_order"
                hint="عدد کوچک‌تر زودتر نمایش داده می‌شود؛ از صفر شروع می‌شود."
              >
                <input
                  v-bind="control"
                  v-model="draft.sort_order"
                  inputmode="numeric"
                  dir="ltr"
                  autocomplete="off"
                />
              </BaseFormField>
            </fieldset>
            <p class="footer-aside-note">
              <BaseIcon name="link" />{{ footerNumber(draft.targets.length) }} مسیر برای این پاورقی
            </p>
          </BaseCard>
          <BaseCard
            v-if="original"
            class="footer-form-section footer-record"
          >
            <h3>اطلاعات ثبت</h3><dl>
              <div>
                <dt>شناسه</dt><dd>
                  <bdi dir="ltr">#{{ footerId }}</bdi><BaseCopyButton
                    :value="String(footerId)"
                    label="شناسه پاورقی"
                  />
                </dd>
              </div><div><dt>ایجاد</dt><dd><time :datetime="original.created_at || undefined">{{ formatApiDateTime(original.created_at) }}</time></dd></div><div><dt>آخرین ویرایش</dt><dd><time :datetime="original.updated_at || undefined">{{ formatApiDateTime(original.updated_at) }}</time></dd></div>
            </dl>
          </BaseCard>
          <BaseCard class="footer-form-section footer-guide">
            <h3>راهنمای محدوده نمایش</h3><p><strong>فقط همین صفحه:</strong> مسیر <bdi dir="ltr">/movies</bdi> فقط در همان صفحه اعمال می‌شود.</p><p><strong>صفحه و زیرمسیرها:</strong> علاوه بر <bdi dir="ltr">/movies</bdi> در <bdi dir="ltr">/movies/example</bdi> هم اعمال می‌شود.</p><p><strong>همهٔ سایت:</strong> مسیر <bdi dir="ltr">/</bdi> با حالت «این صفحه و زیرمسیرها».</p><p>نشانی کامل سایت هم پذیرفته می‌شود؛ سرور فقط مسیر آن را نگه می‌دارد.</p>
          </BaseCard>
        </aside>
      </div>
      <div class="footer-save-bar">
        <span role="status"><BaseIcon :name="dirty ? 'edit' : 'tick-circle'" />{{ pending ? 'در حال ذخیره…' : dirty ? 'تغییرات ذخیره‌نشده دارید' : original ? 'تغییرات ذخیره شده‌اند' : 'آمادهٔ ساخت پاورقی' }}</span><div>
          <RouterLink
            v-if="allowed('list')"
            :to="{ name: 'page-footers', query: returnQuery }"
            class="base-button base-button--secondary"
            :aria-disabled="pending || undefined"
            @click="pending && $event.preventDefault()"
          >
            بازگشت
          </RouterLink><BaseButton
            v-if="canSave"
            type="submit"
            :disabled="pending || (Boolean(original) && !dirty)"
          >
            <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : original || routeId ? 'ذخیره تغییرات' : 'ساخت پاورقی' }}
          </BaseButton>
        </div>
      </div>
    </form>
    <BaseConfirmDialog
      :open="leaveOpen"
      title="خروج بدون ذخیره؟"
      description="تغییرات پاورقی هنوز ذخیره نشده‌اند. با خروج، این تغییرات از دست می‌روند."
      confirm-label="خروج بدون ذخیره"
      cancel-label="ادامه ویرایش"
      @confirm="resolveLeave(true)"
      @cancel="resolveLeave(false)"
    />
  </div>
</template>
