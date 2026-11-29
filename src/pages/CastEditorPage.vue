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
import CastEditorSkeleton from '../components/casts/CastEditorSkeleton.vue'
import CastAvatar from '../components/casts/CastAvatar.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import { useCatalogEditor } from '../composables/useCatalogEditor.js'
import { castCatalog } from '../services/catalog.js'
import { castDraft, castPayload } from '../utils/casts.js'
import { mergeKeywords } from '../utils/catalogSeo.js'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { castNumber as number, castTypes, castName, castEditorTabs, castErrorTab } from '../utils/casts.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/catalog-editor.css'
import '../styles/casts.css'
const BaseRichTextEditor = defineAsyncComponent(() => import('../components/base/BaseRichTextEditor.vue'))
const { original, draft, pending, state, recordId: castId, routeId, allowed, canIdentity, canSeo, seoMethod, dirty, canSave, load, save } = useCatalogEditor(useRoute(), useRouter(), castCatalog, castDraft, castPayload)
usePageLoading(() => state.loading)
const keywordInput = ref(''), keywordError = ref(''), form = ref(null)
const aliasesError = computed(() => Object.entries(state.errors).filter(([key]) => key === 'search_aliases' || key.startsWith('search_aliases.')).flatMap(([, messages]) => messages).join(' '))
const activeTab = ref('identity'), tablist = ref(null)
const contentVisited = ref(false)
watch(activeTab, tab => { if (tab === 'content') contentVisited.value = true })
const tabs = computed(() => castEditorTabs.filter(tab => tab.id !== 'metadata' || original.value))
const tabErrors = computed(() => Object.keys(state.errors).reduce((counts, field) => {
  const tab = castErrorTab(field)
  if (tab) counts[tab] = (counts[tab] || 0) + 1
  return counts
}, keywordError.value ? { seo: 1 } : {}))
const unsaved = computed(() => dirty.value || Boolean(keywordInput.value.trim()))
const { leaveOpen, resolveLeave } = useDraftGuard(unsaved, pending)
const keywordsError = computed(() => keywordError.value || Object.entries(state.errors).filter(([key]) => key === 'seo.keywords' || key.startsWith('seo.keywords.')).flatMap(([, value]) => value).join(' '))
const title = computed(() => routeId.value || castId.value ? canSave.value ? 'ویرایش هنرمند' : 'جزئیات هنرمند' : 'هنرمند جدید')
const mediaFields = [{ key: 'avatar', title: 'مسیر یا نشانی تصویر', note: 'مسیر یا نشانی تصویر چهره هنرمند را وارد کنید.' }]
const metaEntries = computed(() => Object.entries(original.value?.meta || {}).map(([key, value]) => ({ key, value: value === null || value === '' ? 'ثبت نشده' : typeof value === 'object' ? JSON.stringify(value) : String(value) })))
function addKeywords() {
  if (pending.value || !canSeo.value) return false
  try { draft.value.seo.keywords = mergeKeywords(draft.value.seo.keywords, keywordInput.value) }
  catch (error) { keywordError.value = error.message; return false }
  keywordInput.value = ''; keywordError.value = ''; return true
}
function keywordKey(event) { if (!event.isComposing && ['Enter', ',', '،'].includes(event.key)) { event.preventDefault(); addKeywords() } }
async function selectTab(id, focus = false) {
  activeTab.value = id
  if (focus) {
    await nextTick()
    const button = tablist.value?.querySelector('[aria-selected="true"]')
    button?.focus({ preventScroll: true }); button?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}
function tabKey(event, id) {
  const index = tabs.value.findIndex(tab => tab.id === id), length = tabs.value.length
  const next = event.key === 'ArrowLeft' ? (index + 1) % length : event.key === 'ArrowRight' ? (index - 1 + length) % length : event.key === 'Home' ? 0 : event.key === 'End' ? length - 1 : null
  if (next === null) return
  event.preventDefault(); selectTab(tabs.value[next].id, true)
}
async function revealError() {
  const section = keywordError.value ? 'seo' : Object.keys(state.errors).map(castErrorTab).find(Boolean)
  if (section) activeTab.value = section
  await nextTick()
  const panel = form.value?.querySelector(`#cast-panel-${activeTab.value}`)
  const invalid = panel?.querySelector('[aria-invalid="true"]:is(input, textarea, button, [tabindex])') || (section === 'content' && panel?.querySelector('[contenteditable="true"]')) || panel
  invalid?.scrollIntoView({ block: 'center' }); invalid?.focus({ preventScroll: true })
}
async function submit() {
  if (pending.value || !canSave.value) return
  if (keywordInput.value.trim() && !addKeywords()) { await revealError(); return }
  if (!await save()) await revealError()
}
watch(routeId, () => { activeTab.value = 'identity'; keywordInput.value = ''; keywordError.value = '' })
</script>
<template>
  <div class="cast-editor">
    <nav
      class="management-breadcrumb"
      aria-label="مسیر صفحه"
    >
      <RouterLink
        v-if="allowed('list')"
        :to="{ name: 'casts' }"
      >
        <BaseIcon name="arrow-right-01" />هنرمندان
      </RouterLink><span>/</span><span>{{ title }}</span>
    </nav>
    <CastEditorSkeleton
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
      class="cast-editor-form"
      novalidate
      @submit.prevent="submit"
    >
      <header class="cast-editor-intro">
        <span class="cast-page-symbol"><BaseIcon name="profile-2user-bulk" /></span><div>
          <span class="management-eyebrow">هنرمندان و سازندگان آثار</span><h2>
            {{ title }}<template v-if="original">
              · {{ castName(original) }}
            </template>
          </h2><p>مشخصات، تصویر، سئو و بیوگرافی هنرمند را در تب‌های جداگانه مدیریت کنید.</p>
          <dl
            v-if="original"
            class="cast-editor-meta"
          >
            <div><dt>تعداد پست</dt><dd>{{ number(original.post_count) }}</dd></div><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(original.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(original.updated_at) }}</dd></div>
          </dl>
        </div><span
          v-if="castId"
          class="cast-id"
        >شناسه <bdi dir="ltr">#{{ castId }}</bdi><BaseCopyButton
          :value="String(castId)"
          label="شناسه هنرمند"
        /></span>
      </header>
      <p
        v-if="state.partial"
        class="cast-partial-notice"
        role="status"
      >
        <BaseIcon name="info-circle" />مشخصات هنرمند ثبت شده است؛ ذخیره سئو و محتوا کامل نشد. پیش‌نویس شما حفظ شده است و با ذخیره دوباره، بخش باقی‌مانده ثبت می‌شود.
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
        class="base-card cast-editor-tabs"
        role="tablist"
        aria-label="بخش‌های فرم هنرمند"
      >
        <button
          v-for="tab in tabs"
          :id="`cast-tab-${tab.id}`"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          :aria-controls="`cast-panel-${tab.id}`"
          :tabindex="activeTab === tab.id ? 0 : -1"
          @click="selectTab(tab.id)"
          @keydown="tabKey($event, tab.id)"
        >
          <BaseIcon :name="tab.icon" />{{ tab.label }}<span
            v-if="tabErrors[tab.id]"
            class="cast-tab-error"
            :aria-label="`${number(tabErrors[tab.id])} خطا`"
          >{{ number(tabErrors[tab.id]) }}</span>
        </button>
      </div>
      <div class="cast-editor-workspace">
        <div class="cast-editor-main">
          <BaseCard
            v-show="activeTab === 'identity'"
            id="cast-panel-identity"
            class="cast-form-card"
            role="tabpanel"
            aria-labelledby="cast-tab-identity"
            tabindex="0"
          >
            <header class="cast-section-heading">
              <span><BaseIcon name="user" /></span><div><h3>هویت هنرمند</h3><p>نام اصلی، نام فارسی و نقش هنرمند را مشخص کنید. نام فارسی اختیاری است.</p></div>
            </header><fieldset
              class="editor-fieldset admin-form-grid"
              :disabled="pending || !canIdentity"
            >
              <BaseFormField
                v-slot="{ control }"
                label="نام اصلی"
                :error="state.errors.name"
                required
              >
                <input
                  v-bind="control"
                  v-model="draft.name"
                  maxlength="255"
                  dir="auto"
                  placeholder="مثلاً Tom Hanks"
                />
              </BaseFormField><BaseFormField
                v-slot="{ control }"
                label="نام فارسی"
                :error="state.errors.name_fa"
              >
                <input
                  v-bind="control"
                  v-model="draft.name_fa"
                  maxlength="255"
                  placeholder="مثلاً تام هنکس"
                />
              </BaseFormField><BaseFormField
                v-slot="{ control }"
                label="نقش هنرمند"
                :error="state.errors.cast_type"
                required
              >
                <BaseSelect
                  v-bind="control"
                  v-model="draft.cast_type"
                  :options="castTypes"
                  :disabled="pending || !canIdentity"
                  aria-label="نقش هنرمند"
                />
              </BaseFormField><BaseFormField
                v-slot="{ control }"
                class="admin-form-wide"
                label="نام‌های جایگزین جست‌وجو"
                hint="هر نام یا املای دیگر را در یک سطر بنویسید. حداکثر ۳۰ نام."
                :error="aliasesError"
              >
                <textarea
                  v-bind="control"
                  v-model="draft.search_aliases"
                  rows="3"
                  dir="auto"
                />
              </BaseFormField><BaseSlugField
                v-model="draft.slug"
                class="admin-form-wide"
                :title="draft.name"
                :max-length="255"
                :disabled="pending || !canIdentity"
                :error="[state.errors.slug].flat().filter(Boolean).join(' ')"
              />
            </fieldset><p
              v-if="!canIdentity"
              class="cast-permission-note"
            >
              مجوز تغییر مشخصات هنرمند را ندارید.
            </p>
          </BaseCard>
          <BaseCard
            v-show="activeTab === 'artwork'"
            id="cast-panel-artwork"
            class="cast-form-card"
            role="tabpanel"
            aria-labelledby="cast-tab-artwork"
            tabindex="0"
          >
            <header class="cast-section-heading">
              <span><BaseIcon name="gallery" /></span><div><h3>تصویر هنرمند</h3><p>تصویر چهره را انتخاب و پیش از ذخیره بررسی کنید.</p></div>
            </header><div class="cast-media-grid">
              <section
                v-for="field in mediaFields"
                :key="field.key"
                class="cast-media-field"
              >
                <CastAvatar
                  class="cast-preview-avatar"
                  :source="draft[field.key]"
                  :name="draft.name_fa || draft.name"
                /><BaseFormField
                  v-slot="{ control }"
                  :label="field.title"
                  :error="state.errors[field.key]"
                  :hint="field.note"
                >
                  <input
                    v-bind="control"
                    v-model="draft[field.key]"
                    dir="ltr"
                    maxlength="2048"
                    :disabled="pending || !canIdentity"
                    placeholder="https://…"
                  />
                </BaseFormField><div class="cast-media-actions">
                  <button
                    v-if="draft[field.key] && canIdentity"
                    type="button"
                    class="cast-text-action"
                    :disabled="pending"
                    :aria-label="`پاک کردن ${field.title}`"
                    @click="draft[field.key] = ''"
                  >
                    پاک کردن تصویر
                  </button>
                </div>
              </section>
            </div>
          </BaseCard>
          <BaseCard
            v-show="activeTab === 'seo'"
            id="cast-panel-seo"
            class="cast-form-card"
            role="tabpanel"
            aria-labelledby="cast-tab-seo"
            tabindex="0"
          >
            <header class="cast-section-heading">
              <span><BaseIcon name="search-normal" /></span><div><h3>اطلاعات موتور جست‌وجو</h3><p>{{ seoMethod === 'POST' ? 'برای ثبت سئو، عنوان، توضیحات، کلیدواژه و محتوای صفحه را تکمیل کنید.' : 'عنوان و توضیح این صفحه را در نتایج جست‌وجو تنظیم کنید.' }}</p></div>
            </header><p
              v-if="!canSeo"
              class="cast-permission-note"
            >
              مجوز تغییر سئو و محتوای این هنرمند را ندارید.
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
                  placeholder="معرفی کوتاه هنرمند برای نتایج جست‌وجو"
                />
              </BaseFormField><div class="admin-form-wide">
                <BaseFormField
                  v-slot="{ control }"
                  label="کلیدواژه‌ها"
                  :error="keywordsError"
                  hint="با زدن اینتر یا ویرگول، کلیدواژه‌ها را اضافه کنید."
                >
                  <div class="cast-keyword-input">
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
                  class="cast-keywords"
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
            id="cast-panel-content"
            class="cast-form-card"
            role="tabpanel"
            aria-labelledby="cast-tab-content"
            tabindex="0"
          >
            <header class="cast-section-heading">
              <span><BaseIcon name="note-text" /></span><div><h3>بیوگرافی و محتوای صفحه</h3><p>زندگی‌نامه، فعالیت‌ها و معرفی کامل هنرمند را با ویرایشگر بنویسید.</p></div>
            </header><BaseRichTextEditor
              v-if="contentVisited"
              v-model="draft.html_content"
              profile="landing"
              label="بیوگرافی و محتوای صفحه"
              :disabled="pending || !canSeo"
            /><p
              v-if="state.errors.html_content"
              class="field-error"
              role="alert"
            >
              {{ [state.errors.html_content].flat().join(' ') }}
            </p>
          </BaseCard>
          <BaseCard
            v-if="original"
            v-show="activeTab === 'metadata'"
            id="cast-panel-metadata"
            class="cast-form-card"
            role="tabpanel"
            aria-labelledby="cast-tab-metadata"
            tabindex="0"
          >
            <div class="cast-metadata">
              <header class="cast-metadata-heading">
                <BaseIcon name="info-circle" /><h3>اطلاعات تکمیلی ثبت‌شده</h3><small>{{ number(metaEntries.length) }} مورد</small>
              </header>
              <p>اطلاعات ثبت‌شده در این بخش برای بررسی نمایش داده می‌شوند.</p>
              <dl v-if="metaEntries.length">
                <div
                  v-for="entry in metaEntries"
                  :key="entry.key"
                >
                  <dt><bdi dir="ltr">{{ entry.key }}</bdi></dt><dd dir="auto">
                    {{ entry.value }}
                  </dd>
                </div>
              </dl>
              <p v-else>
                اطلاعات تکمیلی برای این هنرمند ثبت نشده است.
              </p>
            </div>
          </BaseCard>
        </div>
      </div>
      <footer class="editor-save-bar">
        <div class="editor-save-status">
          <span :class="{ 'is-dirty': unsaved }" /><div><strong>{{ pending ? 'در حال انجام عملیات…' : unsaved ? 'تغییرات هنرمند ذخیره نشده‌اند' : 'اطلاعات هنرمند آماده است' }}</strong><small>{{ canSave ? 'تغییرات با ذخیره در سامانه ثبت می‌شوند.' : 'مشاهده اطلاعات هنرمند' }}</small></div>
        </div><div>
          <BaseButton
            v-if="allowed('list')"
            variant="secondary"
            :disabled="pending"
            @click="$router.push({ name: 'casts' })"
          >
            بازگشت به هنرمندان
          </BaseButton><BaseButton
            v-if="canSave"
            type="submit"
            :disabled="pending || (Boolean(castId) && !unsaved)"
          >
            <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : castId ? 'ذخیره تغییرات' : 'ساخت هنرمند' }}
          </BaseButton>
        </div>
      </footer>
    </form>

    <BaseConfirmDialog
      :open="leaveOpen"
      title="تغییرات هنرمند ذخیره نشده‌اند"
      description="با خروج از صفحه، تغییرات ذخیره‌نشده این هنرمند کنار گذاشته می‌شوند."
      confirm-label="خروج بدون ذخیره"
      cancel-label="ادامه ویرایش"
      @confirm="resolveLeave(true)"
      @cancel="resolveLeave(false)"
    />
  </div>
</template>
