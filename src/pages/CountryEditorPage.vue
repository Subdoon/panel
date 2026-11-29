<script setup>
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseFormField from '../components/base/BaseFormField.vue'
import BaseSlugField from '../components/base/BaseSlugField.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import BaseSkeleton from '../components/base/BaseSkeleton.vue'
import CountryEditorSkeleton from '../components/countries/CountryEditorSkeleton.vue'
import { useCatalogEditor } from '../composables/useCatalogEditor.js'
import { countryCatalog } from '../services/catalog.js'
import { countryDraft, countryPayload } from '../utils/countries.js'
import { useEditorTabs } from '../composables/useEditorTabs.js'
import { mergeKeywords } from '../utils/catalogSeo.js'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { countryNumber as number } from '../utils/countries.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/catalog-editor.css'
import '../styles/countries.css'
const BaseRichTextEditor = defineAsyncComponent(() => import('../components/base/BaseRichTextEditor.vue'))
const { original, draft, pending, state, recordId: countryId, routeId, allowed, canIdentity, canSeo, seoMethod, dirty, canSave, load, save } = useCatalogEditor(useRoute(), useRouter(), countryCatalog, countryDraft, countryPayload)
usePageLoading(() => state.loading)
const keywordInput = ref(''), keywordError = ref(''), form = ref(null)
const tabs = [
  { id: 'identity', label: 'مشخصات کشور', icon: 'global', fields: ['name', 'slug'] },
  { id: 'seo', label: 'سئو', icon: 'search-normal', fields: ['seo'] },
  { id: 'content', label: 'محتوای صفحه', icon: 'note-text', fields: ['html_content'] },
]
const errors = computed(() => ({ ...state.errors, ...(keywordError.value ? { 'seo.keywords': keywordError.value } : {}) }))
const { activeTab, tablist, tabErrors, visited, selectTab, tabKey, revealError, resetTabs } = useEditorTabs({ tabs, errors, form, prefix: 'country' })
const unsaved = computed(() => dirty.value || Boolean(keywordInput.value.trim()))
const { leaveOpen, resolveLeave } = useDraftGuard(unsaved, pending)
const keywordsError = computed(() => keywordError.value || Object.entries(state.errors).filter(([key]) => key === 'seo.keywords' || key.startsWith('seo.keywords.')).flatMap(([, value]) => value).join(' '))
const title = computed(() => routeId.value || countryId.value ? canSave.value ? 'ویرایش کشور' : 'جزئیات کشور' : 'کشور جدید')
const metadata = computed(() => Object.entries(original.value?.meta || {}).map(([key, value]) => ({
  key, value: value === null ? 'ثبت نشده' : typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value),
})))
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
watch(routeId, () => { resetTabs(); keywordInput.value = ''; keywordError.value = '' })
</script>
<template>
  <div class="country-editor">
    <nav
      class="management-breadcrumb"
      aria-label="مسیر صفحه"
    >
      <RouterLink
        v-if="allowed('list')"
        :to="{ name: 'countries' }"
      >
        <BaseIcon name="arrow-right-01" />کشورها
      </RouterLink><span>/</span><span>{{ title }}</span>
    </nav>
    <CountryEditorSkeleton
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
      class="country-editor-form"
      novalidate
      @submit.prevent="submit"
    >
      <header class="country-editor-intro">
        <span class="country-page-symbol"><BaseIcon name="global" /></span><div>
          <span class="management-eyebrow">دسته‌بندی محتوای ساب‌دون</span><h2>
            {{ title }}<template v-if="original">
              · {{ original.name }}
            </template>
          </h2><p>نام، سئو و محتوای صفحه کشور را در یک جا مدیریت کنید.</p>
        </div><span
          v-if="countryId"
          class="country-id"
        >شناسه <bdi dir="ltr">#{{ countryId }}</bdi><BaseCopyButton
          :value="String(countryId)"
          label="شناسه کشور"
        /></span>
      </header>
      <p
        v-if="state.partial"
        class="country-partial-notice"
        role="status"
      >
        <BaseIcon name="info-circle" />مشخصات کشور ثبت شده است؛ ذخیره سئو و محتوا کامل نشد. پیش‌نویس شما حفظ شده است و با ذخیره دوباره، بخش باقی‌مانده ثبت می‌شود.
      </p>
      <p
        v-if="state.errors.form"
        class="field-error"
        role="alert"
      >
        {{ [state.errors.form].flat().join(' ') }}
      </p>
      <div class="country-editor-workspace">
        <div class="country-editor-main">
          <div
            ref="tablist"
            class="base-card country-editor-tabs"
            role="tablist"
            aria-label="بخش‌های فرم کشور"
          >
            <button
              v-for="tab in tabs"
              :id="`country-tab-${tab.id}`"
              :key="tab.id"
              type="button"
              role="tab"
              :aria-selected="activeTab === tab.id"
              :aria-controls="`country-panel-${tab.id}`"
              :tabindex="activeTab === tab.id ? 0 : -1"
              @click="selectTab(tab.id)"
              @keydown="tabKey($event, tab.id)"
            >
              <BaseIcon :name="tab.icon" /><span>{{ tab.label }}</span><span
                v-if="tabErrors[tab.id]"
                class="country-tab-errors"
                :aria-label="`${number(tabErrors[tab.id])} خطا`"
              >{{ number(tabErrors[tab.id]) }}</span>
            </button>
          </div>
          <section
            v-show="activeTab === 'identity'"
            id="country-panel-identity"
            class="country-tab-panel"
            role="tabpanel"
            aria-labelledby="country-tab-identity"
            tabindex="0"
          >
            <BaseCard
              id="country-identity"
              class="country-form-card"
            >
              <header class="country-section-heading">
                <span><BaseIcon name="global" /></span><div><h3>مشخصات کشور</h3><p>نام کشور و نامک صفحهٔ آن را وارد کنید.</p></div>
              </header><fieldset
                class="editor-fieldset admin-form-grid"
                :disabled="pending || !canIdentity"
              >
                <BaseFormField
                  v-slot="{ control }"
                  label="نام کشور"
                  :error="state.errors.name"
                  required
                >
                  <input
                    v-bind="control"
                    v-model="draft.name"
                    maxlength="255"
                    placeholder="مثلاً کره جنوبی"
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
                class="country-permission-note"
              >
                مجوز تغییر مشخصات کشور را ندارید.
              </p>
            </BaseCard>
            <BaseCard
              v-if="original"
              id="country-metadata"
              class="country-form-card"
            >
              <details class="country-metadata">
                <summary>اطلاعات تکمیلی ثبت‌شده <span>{{ number(metadata.length) }} مورد</span></summary>
                <p>داده‌های ثبت‌شدهٔ صفحه برای بررسی دقیق‌تر؛ سئو و محتوا از تب‌های مربوط ویرایش می‌شوند.</p>
                <dl v-if="metadata.length">
                  <div
                    v-for="entry in metadata"
                    :key="entry.key"
                  >
                    <dt><bdi dir="ltr">{{ entry.key }}</bdi></dt><dd dir="auto">
                      {{ entry.value }}
                    </dd>
                  </div>
                </dl>
                <p v-else>
                  اطلاعات تکمیلی برای این کشور ثبت نشده است.
                </p>
              </details>
            </BaseCard>
          </section>
          <BaseCard
            v-show="activeTab === 'seo'"
            id="country-panel-seo"
            role="tabpanel"
            aria-labelledby="country-tab-seo"
            tabindex="0"
            class="country-form-card"
          >
            <header class="country-section-heading">
              <span><BaseIcon name="search-normal" /></span><div><h3>اطلاعات موتور جست‌وجو</h3><p>{{ seoMethod === 'POST' ? 'برای ثبت سئو، عنوان، توضیحات، کلیدواژه و محتوای صفحه را تکمیل کنید.' : 'عنوان و توضیح این صفحه را در نتایج جست‌وجو تنظیم کنید.' }}</p></div>
            </header><p
              v-if="!canSeo"
              class="country-permission-note"
            >
              مجوز تغییر سئو و محتوای این کشور را ندارید.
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
                  placeholder="توضیحی کوتاه و روشن درباره این کشور"
                />
              </BaseFormField><div class="admin-form-wide">
                <BaseFormField
                  v-slot="{ control }"
                  label="کلیدواژه‌ها"
                  :error="keywordsError"
                  hint="با زدن اینتر یا ویرگول، کلیدواژه‌ها را اضافه کنید."
                >
                  <div class="country-keyword-input">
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
                  class="country-keywords"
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
            id="country-panel-content"
            role="tabpanel"
            aria-labelledby="country-tab-content"
            tabindex="0"
            class="country-form-card"
          >
            <header class="country-section-heading">
              <span><BaseIcon name="note-text" /></span><div><h3>محتوای صفحه کشور</h3><p>متن معرفی و توضیحات کامل این کشور را بنویسید.</p></div>
            </header><Suspense v-if="visited.has('content')">
              <BaseRichTextEditor
                v-model="draft.html_content"
                profile="landing"
                label="محتوای صفحه کشور"
                :disabled="pending || !canSeo"
              /><template #fallback>
                <BaseSkeleton
                  style="height: 360px"
                  aria-label="در حال آماده‌سازی ویرایشگر"
                />
              </template>
            </Suspense><p
              v-if="state.errors.html_content"
              class="field-error"
              role="alert"
            >
              {{ [state.errors.html_content].flat().join(' ') }}
            </p>
          </BaseCard>
        </div><aside
          class="country-editor-aside"
          aria-label="وضعیت کشور"
        >
          <BaseCard class="country-form-card country-status-card">
            <div
              class="country-draft-state"
              :class="{ 'is-dirty': unsaved }"
            >
              <span />{{ unsaved ? 'تغییرات ذخیره‌نشده' : countryId ? 'اطلاعات ثبت‌شده' : 'آماده ساخت کشور' }}
            </div><dl v-if="original">
              <div><dt>تعداد پست</dt><dd>{{ number(original.post_count) }}</dd></div><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(original.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(original.updated_at) }}</dd></div>
            </dl>
          </BaseCard>
        </aside>
      </div>
      <footer class="editor-save-bar">
        <div class="editor-save-status">
          <span :class="{ 'is-dirty': unsaved }" /><div><strong>{{ pending ? 'در حال انجام عملیات…' : unsaved ? 'تغییرات کشور ذخیره نشده‌اند' : 'اطلاعات کشور آماده است' }}</strong><small>{{ canSave ? 'تغییرات با ذخیره در سامانه ثبت می‌شوند.' : 'مشاهده اطلاعات کشور' }}</small></div>
        </div><div>
          <BaseButton
            v-if="allowed('list')"
            variant="secondary"
            :disabled="pending"
            aria-label="بازگشت به کشورها"
            @click="$router.push({ name: 'countries' })"
          >
            <BaseIcon name="arrow-right-01" />کشورها
          </BaseButton><BaseButton
            v-if="canSave"
            type="submit"
            :disabled="pending || (Boolean(countryId) && !unsaved)"
          >
            <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : countryId ? 'ذخیره تغییرات' : 'ساخت کشور' }}
          </BaseButton>
        </div>
      </footer>
    </form>
    <BaseConfirmDialog
      :open="leaveOpen"
      title="تغییرات کشور ذخیره نشده‌اند"
      description="با خروج از صفحه، تغییرات ذخیره‌نشده این کشور کنار گذاشته می‌شوند."
      confirm-label="خروج بدون ذخیره"
      cancel-label="ادامه ویرایش"
      @confirm="resolveLeave(true)"
      @cancel="resolveLeave(false)"
    />
  </div>
</template>
