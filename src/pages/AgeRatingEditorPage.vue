<script setup>
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseFormField from '../components/base/BaseFormField.vue'
import BaseSlugField from '../components/base/BaseSlugField.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import AgeRatingMetadata from '../components/age-ratings/AgeRatingMetadata.vue'
import AgeRatingEditorSkeleton from '../components/age-ratings/AgeRatingEditorSkeleton.vue'
import { useCatalogEditor } from '../composables/useCatalogEditor.js'
import { ageRatingCatalog } from '../services/catalog.js'
import { ageRatingDraft, ageRatingPayload } from '../utils/ageRatings.js'
import { mergeKeywords } from '../utils/catalogSeo.js'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { ageRatingNumber as number, ageRatingEditorTabs as tabs, ageRatingErrorTab } from '../utils/ageRatings.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/catalog-editor.css'
import '../styles/age-ratings.css'
const BaseRichTextEditor = defineAsyncComponent(() => import('../components/base/BaseRichTextEditor.vue'))
const { original, draft, pending, state, recordId: ageRatingId, routeId, allowed, canIdentity, canSeo, seoMethod, dirty, canSave, load, save } = useCatalogEditor(useRoute(), useRouter(), ageRatingCatalog, ageRatingDraft, ageRatingPayload)
usePageLoading(() => state.loading)
const keywordInput = ref(''), keywordError = ref(''), form = ref(null)
const activeTab = ref('identity'), tablist = ref(null)
const contentVisited = ref(false)
watch(activeTab, tab => { if (tab === 'content') contentVisited.value = true })
const tabErrors = computed(() => Object.keys(state.errors).reduce((counts, field) => { const tab = ageRatingErrorTab(field); if (tab) counts[tab] = (counts[tab] || 0) + 1; return counts }, keywordError.value ? { seo: 1 } : {}))
const unsaved = computed(() => dirty.value || Boolean(keywordInput.value.trim()))
const { leaveOpen, resolveLeave } = useDraftGuard(unsaved, pending)
const keywordsError = computed(() => keywordError.value || Object.entries(state.errors).filter(([key]) => key === 'seo.keywords' || key.startsWith('seo.keywords.')).flatMap(([, value]) => value).join(' '))
const title = computed(() => routeId.value || ageRatingId.value ? canSave.value ? 'ویرایش رده سنی' : 'جزئیات رده سنی' : 'رده سنی جدید')
async function selectTab(id, focus = false) {
  activeTab.value = id
  if (focus) { await nextTick(); const button = tablist.value?.querySelector('[aria-selected="true"]'); button?.focus({ preventScroll: true }); button?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }
}
function tabKey(event, id) {
  const index = tabs.findIndex(tab => tab.id === id), length = tabs.length
  const next = event.key === 'ArrowLeft' ? (index + 1) % length : event.key === 'ArrowRight' ? (index - 1 + length) % length : event.key === 'Home' ? 0 : event.key === 'End' ? length - 1 : null
  if (next === null) return
  event.preventDefault(); selectTab(tabs[next].id, true)
}
async function revealError() {
  const section = keywordError.value ? 'seo' : Object.keys(state.errors).map(ageRatingErrorTab).find(Boolean)
  if (section) activeTab.value = section
  await nextTick()
  const panel = form.value?.querySelector(`#age-rating-panel-${activeTab.value}`)
  const invalid = panel?.querySelector('[aria-invalid="true"]:is(input, textarea, button, [tabindex])') || (section === 'content' && panel?.querySelector('[contenteditable="true"]')) || panel
  invalid?.scrollIntoView({ block: 'center' }); invalid?.focus({ preventScroll: true })
}
function addKeywords() {
  if (pending.value || !canSeo.value) return false
  try { draft.value.seo.keywords = mergeKeywords(draft.value.seo.keywords, keywordInput.value) }
  catch (error) { keywordError.value = error.message; return false }
  keywordInput.value = ''; keywordError.value = ''; return true
}
function keywordKey(event) { if (!event.isComposing && ['Enter', ',', '،'].includes(event.key)) { event.preventDefault(); addKeywords() } }
async function submit() {
  if (pending.value || !canSave.value) return
  if (keywordInput.value.trim() && !addKeywords()) { await revealError(); return }
  if (!await save()) await revealError()
}
</script>
<template>
  <div class="age-rating-editor">
    <nav
      class="management-breadcrumb"
      aria-label="مسیر صفحه"
    >
      <RouterLink
        v-if="allowed('list')"
        :to="{ name: 'age-ratings' }"
      >
        <BaseIcon name="arrow-right-01" />رده‌های سنی
      </RouterLink><span>/</span><span>{{ title }}</span>
    </nav>
    <AgeRatingEditorSkeleton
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
      class="age-rating-editor-form"
      novalidate
      @submit.prevent="submit"
    >
      <header class="age-rating-editor-intro">
        <span class="age-rating-page-symbol"><BaseIcon name="shield-tick" /></span><div>
          <span class="management-eyebrow">راهنمای سنی محتوای ساب‌دون</span><h2>
            {{ title }}<template v-if="original">
              · {{ original.name }}
            </template>
          </h2><p>نام و نامک، سئو و متن معرفی رده سنی را در بخش‌های مشخص مدیریت کنید.</p>
          <dl
            v-if="original"
            class="age-rating-editor-meta"
          >
            <div><dt>تعداد پست</dt><dd>{{ number(original.post_count) }}</dd></div><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(original.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(original.updated_at) }}</dd></div>
          </dl>
        </div><span
          v-if="ageRatingId"
          class="age-rating-id"
        >شناسه <bdi dir="ltr">#{{ ageRatingId }}</bdi><BaseCopyButton
          :value="String(ageRatingId)"
          label="شناسه رده سنی"
        /></span>
      </header>
      <p
        v-if="state.partial"
        class="age-rating-partial-notice"
        role="status"
      >
        <BaseIcon name="info-circle" />مشخصات رده سنی ثبت شده است؛ ذخیره سئو و محتوا کامل نشد. پیش‌نویس شما حفظ شده است و با ذخیره دوباره، بخش باقی‌مانده ثبت می‌شود.
      </p>
      <p
        v-if="state.errors.form"
        class="field-error"
        role="alert"
      >
        {{ [state.errors.form].flat().join(' ') }}
      </p>
      <div
        ref="tablist"
        class="base-card age-rating-editor-tabs"
        role="tablist"
        aria-label="بخش‌های فرم رده سنی"
      >
        <button
          v-for="tab in tabs"
          :id="`age-rating-tab-${tab.id}`"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          :aria-controls="`age-rating-panel-${tab.id}`"
          :tabindex="activeTab === tab.id ? 0 : -1"
          @click="selectTab(tab.id)"
          @keydown="tabKey($event, tab.id)"
        >
          <BaseIcon :name="tab.icon" />{{ tab.label }}<span
            v-if="tabErrors[tab.id]"
            class="age-rating-tab-errors"
            :aria-label="`${number(tabErrors[tab.id])} خطا`"
          >{{ number(tabErrors[tab.id]) }}</span>
        </button>
      </div>
      <div
        class="age-rating-editor-workspace"
        :class="{ 'with-preview': activeTab === 'seo' }"
      >
        <div class="age-rating-editor-main">
          <BaseCard
            v-show="activeTab === 'identity'"
            id="age-rating-panel-identity"
            class="age-rating-form-card"
            role="tabpanel"
            aria-labelledby="age-rating-tab-identity"
            tabindex="0"
          >
            <header class="age-rating-section-heading">
              <span><BaseIcon name="shield-tick" /></span><div><h3>مشخصات رده سنی</h3><p>نام رسمی رده را وارد کنید؛ مثلاً PG-13 یا مناسب همه سنین.</p></div>
            </header><fieldset
              class="editor-fieldset admin-form-grid"
              :disabled="pending || !canIdentity"
            >
              <BaseFormField
                v-slot="{ control }"
                label="نام رده سنی"
                :error="state.errors.name"
                required
              >
                <input
                  v-bind="control"
                  v-model="draft.name"
                  maxlength="255"
                  placeholder="مثلاً PG-13"
                />
              </BaseFormField><BaseSlugField
                v-model="draft.slug"
                :title="draft.name"
                :max-length="255"
                :disabled="pending || !canIdentity"
                :error="[state.errors.slug].flat().filter(Boolean).join(' ')"
              />
            </fieldset><p
              v-if="!canIdentity"
              class="age-rating-permission-note"
            >
              مجوز تغییر مشخصات رده سنی را ندارید.
            </p>
          </BaseCard>
          <BaseCard
            v-show="activeTab === 'seo'"
            id="age-rating-panel-seo"
            class="age-rating-form-card"
            role="tabpanel"
            aria-labelledby="age-rating-tab-seo"
            tabindex="0"
          >
            <header class="age-rating-section-heading">
              <span><BaseIcon name="search-normal" /></span><div><h3>اطلاعات سئو</h3><p>{{ seoMethod === 'POST' ? 'برای ثبت سئو، عنوان، توضیحات، کلیدواژه و محتوای صفحه را تکمیل کنید.' : 'عنوان و توضیح این صفحه را در نتایج جست‌وجو تنظیم کنید.' }}</p></div>
            </header><p
              v-if="!canSeo"
              class="age-rating-permission-note"
            >
              مجوز تغییر سئو و محتوای این رده سنی را ندارید.
            </p><fieldset
              class="editor-fieldset admin-form-grid"
              :disabled="pending || !canSeo"
            >
              <BaseFormField
                v-slot="{ control }"
                class="admin-form-wide"
                label="عنوان سئو"
                :error="state.errors['seo.title']"
                :hint="`${number(draft.seo.title.length)} از ۲۵۵ نویسه`"
              >
                <input
                  v-bind="control"
                  v-model="draft.seo.title"
                  maxlength="255"
                  :placeholder="draft.name || 'عنوان صفحه در نتایج جست‌وجو'"
                />
              </BaseFormField><BaseFormField
                v-slot="{ control }"
                class="admin-form-wide"
                label="توضیحات سئو"
                :error="state.errors['seo.description']"
                :hint="`${number(draft.seo.description.length)} از ۵۰۰ نویسه`"
              >
                <textarea
                  v-bind="control"
                  v-model="draft.seo.description"
                  maxlength="500"
                  rows="4"
                  placeholder="توضیحی کوتاه و روشن درباره این رده سنی"
                />
              </BaseFormField><div class="admin-form-wide">
                <BaseFormField
                  v-slot="{ control }"
                  label="کلیدواژه‌ها"
                  :error="keywordsError"
                  hint="با زدن اینتر یا ویرگول، کلیدواژه‌ها را اضافه کنید."
                >
                  <div class="age-rating-keyword-input">
                    <input
                      v-bind="control"
                      v-model="keywordInput"
                      placeholder="کلیدواژه تازه…"
                      @keydown="keywordKey"
                    /><BaseButton
                      variant="secondary"
                      :disabled="pending || !canSeo || !keywordInput.trim()"
                      @click="addKeywords"
                    >
                      افزودن
                    </BaseButton>
                  </div>
                </BaseFormField><ul
                  v-if="draft.seo.keywords.length"
                  class="age-rating-keywords"
                  aria-label="کلیدواژه‌های انتخاب‌شده"
                >
                  <li
                    v-for="(word, index) in draft.seo.keywords"
                    :key="index"
                  >
                    <span>{{ word }}</span><button
                      v-if="canSeo"
                      type="button"
                      :disabled="pending"
                      :aria-label="`حذف کلیدواژه ${word}`"
                      @click="draft.seo.keywords.splice(index, 1)"
                    >
                      <BaseIcon name="close-circle" />
                    </button>
                  </li>
                </ul>
              </div><BaseFormField
                v-slot="{ control }"
                class="admin-form-wide"
                label="نشانی اصلی صفحه"
                :error="state.errors['seo.canonical_url']"
                hint="اختیاری؛ نشانی اصلی این صفحه برای موتورهای جست‌وجو."
              >
                <input
                  v-bind="control"
                  v-model="draft.seo.canonical_url"
                  type="url"
                  dir="ltr"
                  maxlength="2048"
                  placeholder="https://…"
                />
              </BaseFormField>
            </fieldset>
          </BaseCard>
          <BaseCard
            v-show="activeTab === 'content'"
            id="age-rating-panel-content"
            class="age-rating-form-card"
            role="tabpanel"
            aria-labelledby="age-rating-tab-content"
            tabindex="0"
          >
            <header class="age-rating-section-heading">
              <span><BaseIcon name="note-text" /></span><div><h3>محتوای صفحه رده سنی</h3><p>متن معرفی و توضیحات کامل این رده سنی را بنویسید.</p></div>
            </header><BaseRichTextEditor
              v-if="contentVisited"
              v-model="draft.html_content"
              profile="landing"
              label="محتوای صفحه رده سنی"
              :disabled="pending || !canSeo"
            /><p
              v-if="state.errors.html_content"
              class="field-error"
              role="alert"
            >
              {{ [state.errors.html_content].flat().join(' ') }}
            </p>
          </BaseCard>
        </div>
        <aside
          v-if="activeTab === 'seo'"
          aria-label="پیش‌نمایش نتیجه جست‌وجو"
        >
          <BaseCard class="age-rating-form-card age-rating-preview-card">
            <span class="management-eyebrow">پیش‌نمایش موتور جست‌وجو</span><span class="age-rating-search-source"><BaseIcon name="global" />ساب‌دون · صفحه رده سنی</span><bdi
              v-if="draft.seo.canonical_url"
              class="age-rating-search-url"
              dir="ltr"
            >{{ draft.seo.canonical_url }}</bdi><h3>{{ draft.seo.title || draft.name || 'عنوان صفحه رده سنی' }}</h3><p>{{ draft.seo.description || 'توضیحات سئو پس از تکمیل در این بخش نمایش داده می‌شود.' }}</p>
          </BaseCard>
        </aside>
      </div>
      <AgeRatingMetadata
        v-if="original"
        :metadata="original.meta"
      />
      <footer class="editor-save-bar">
        <div class="editor-save-status">
          <span :class="{ 'is-dirty': unsaved }" /><div><strong>{{ pending ? 'در حال انجام عملیات…' : unsaved ? 'تغییرات رده سنی ذخیره نشده‌اند' : 'اطلاعات رده سنی آماده است' }}</strong><small>{{ canSave ? 'تغییرات با ذخیره در سامانه ثبت می‌شوند.' : 'مشاهده اطلاعات رده سنی' }}</small></div>
        </div><div>
          <BaseButton
            v-if="allowed('list')"
            variant="secondary"
            :disabled="pending"
            @click="$router.push({ name: 'age-ratings' })"
          >
            بازگشت به رده‌های سنی
          </BaseButton><BaseButton
            v-if="canSave"
            type="submit"
            :disabled="pending || (Boolean(ageRatingId) && !unsaved)"
          >
            <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : ageRatingId ? 'ذخیره تغییرات' : 'ساخت رده سنی' }}
          </BaseButton>
        </div>
      </footer>
    </form>
    <BaseConfirmDialog
      :open="leaveOpen"
      title="تغییرات رده سنی ذخیره نشده‌اند"
      description="با خروج از صفحه، تغییرات ذخیره‌نشده این رده سنی کنار گذاشته می‌شوند."
      confirm-label="خروج بدون ذخیره"
      cancel-label="ادامه ویرایش"
      @confirm="resolveLeave(true)"
      @cancel="resolveLeave(false)"
    />
  </div>
</template>
