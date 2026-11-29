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
import GenreEditorSkeleton from '../components/genres/GenreEditorSkeleton.vue'
import PostVisual from '../components/posts/PostVisual.vue'
import { useCatalogEditor } from '../composables/useCatalogEditor.js'
import { genreCatalog } from '../services/catalog.js'
import { genreDraft, genrePayload } from '../utils/genres.js'
import { mergeKeywords } from '../utils/catalogSeo.js'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { genreNumber as number, genreEditorTabs as tabs, genreErrorTab } from '../utils/genres.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/catalog-editor.css'
import '../styles/genres.css'
const BaseRichTextEditor = defineAsyncComponent(() => import('../components/base/BaseRichTextEditor.vue'))
const { original, draft, pending, state, recordId: genreId, routeId, allowed, canIdentity, canSeo, seoMethod, dirty, canSave, load, save } = useCatalogEditor(useRoute(), useRouter(), genreCatalog, genreDraft, genrePayload)
usePageLoading(() => state.loading)
const keywordInput = ref(''), keywordError = ref(''), form = ref(null)
const activeTab = ref('identity'), tablist = ref(null)
const contentVisited = ref(false)
watch(activeTab, tab => { if (tab === 'content') contentVisited.value = true })
const tabErrors = computed(() => Object.keys(state.errors).reduce((counts, field) => { const tab = genreErrorTab(field); if (tab) counts[tab] = (counts[tab] || 0) + 1; return counts }, keywordError.value ? { seo: 1 } : {}))
const unsaved = computed(() => dirty.value || Boolean(keywordInput.value.trim()))
const { leaveOpen, resolveLeave } = useDraftGuard(unsaved, pending)
const keywordsError = computed(() => keywordError.value || Object.entries(state.errors).filter(([key]) => key === 'seo.keywords' || key.startsWith('seo.keywords.')).flatMap(([, value]) => value).join(' '))
const title = computed(() => routeId.value || genreId.value ? canSave.value ? 'ویرایش ژانر' : 'جزئیات ژانر' : 'ژانر جدید')
const mediaFields = [{ key: 'thumbnail', collection: 'post_thumbnail', title: 'تصویر بندانگشتی', ratio: '۲ به ۳', note: 'تصویر عمودی ژانر در کارت‌ها و فهرست‌ها' }, { key: 'cover', collection: 'post_cover', title: 'کاور ژانر', ratio: '۱۶ به ۹', note: 'تصویر عریض برای معرفی صفحه ژانر' }]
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
  const section = keywordError.value ? 'seo' : Object.keys(state.errors).map(genreErrorTab).find(Boolean)
  if (section) activeTab.value = section
  await nextTick()
  const panel = form.value?.querySelector(`#genre-panel-${activeTab.value}`)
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
  <div class="genre-editor">
    <nav
      class="management-breadcrumb"
      aria-label="مسیر صفحه"
    >
      <RouterLink
        v-if="allowed('list')"
        :to="{ name: 'genres' }"
      >
        <BaseIcon name="arrow-right-01" />ژانرها
      </RouterLink><span>/</span><span>{{ title }}</span>
    </nav>
    <GenreEditorSkeleton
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
      class="genre-editor-form"
      novalidate
      @submit.prevent="submit"
    >
      <header class="genre-editor-intro">
        <span class="genre-page-symbol"><BaseIcon name="category" /></span><div>
          <span class="management-eyebrow">دسته‌بندی محتوای ساب‌دون</span><h2>
            {{ title }}<template v-if="original">
              · {{ original.name }}
            </template>
          </h2><p>مشخصات، تصاویر و محتوای ژانر را در بخش‌های جداگانه مدیریت کنید.</p>
          <dl
            v-if="original"
            class="genre-editor-meta"
          >
            <div><dt>تعداد پست</dt><dd>{{ number(original.post_count) }}</dd></div><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(original.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(original.updated_at) }}</dd></div>
          </dl>
        </div><span
          v-if="genreId"
          class="genre-id"
        >شناسه <bdi dir="ltr">#{{ genreId }}</bdi><BaseCopyButton
          :value="String(genreId)"
          label="شناسه ژانر"
        /></span>
      </header>
      <p
        v-if="state.partial"
        class="genre-partial-notice"
        role="status"
      >
        <BaseIcon name="info-circle" />مشخصات ژانر ثبت شده است؛ ذخیره سئو و محتوا کامل نشد. پیش‌نویس شما حفظ شده است و با ذخیره دوباره، بخش باقی‌مانده ثبت می‌شود.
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
        class="base-card genre-editor-tabs"
        role="tablist"
        aria-label="بخش‌های فرم ژانر"
      >
        <button
          v-for="tab in tabs"
          :id="`genre-tab-${tab.id}`"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          :aria-controls="`genre-panel-${tab.id}`"
          :tabindex="activeTab === tab.id ? 0 : -1"
          @click="selectTab(tab.id)"
          @keydown="tabKey($event, tab.id)"
        >
          <BaseIcon :name="tab.icon" />{{ tab.label }}<span
            v-if="tabErrors[tab.id]"
            class="genre-tab-errors"
            :aria-label="`${number(tabErrors[tab.id])} خطا`"
          >{{ number(tabErrors[tab.id]) }}</span>
        </button>
      </div>
      <div class="genre-editor-workspace">
        <div class="genre-editor-main">
          <BaseCard
            v-show="activeTab === 'identity'"
            id="genre-panel-identity"
            class="genre-form-card"
            role="tabpanel"
            aria-labelledby="genre-tab-identity"
            tabindex="0"
          >
            <header class="genre-section-heading">
              <span><BaseIcon name="category" /></span><div><h3>مشخصات ژانر</h3><p>نامی آشنا و نامکی خوانا برای این دسته‌بندی انتخاب کنید.</p></div>
            </header><fieldset
              class="editor-fieldset admin-form-grid"
              :disabled="pending || !canIdentity"
            >
              <BaseFormField
                v-slot="{ control }"
                label="نام ژانر"
                :error="state.errors.name"
                required
              >
                <input
                  v-bind="control"
                  v-model="draft.name"
                  maxlength="255"
                  placeholder="مثلاً علمی تخیلی"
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
              class="genre-permission-note"
            >
              مجوز تغییر مشخصات ژانر را ندارید.
            </p>
          </BaseCard>
          <BaseCard
            v-show="activeTab === 'artwork'"
            id="genre-panel-artwork"
            class="genre-form-card"
            role="tabpanel"
            aria-labelledby="genre-tab-artwork"
            tabindex="0"
          >
            <header class="genre-section-heading">
              <span><BaseIcon name="gallery" /></span><div><h3>تصاویر ژانر</h3><p>مسیر یا نشانی تصویر بندانگشتی و کاور را وارد کنید.</p></div>
            </header><div class="genre-media-grid">
              <section
                v-for="field in mediaFields"
                :key="field.key"
                class="genre-media-field"
              >
                <header class="genre-media-heading">
                  <h4>{{ field.title }}</h4><span>{{ field.ratio }}</span>
                </header>
                <div class="genre-media-preview">
                  <PostVisual
                    :class="field.key === 'thumbnail' ? 'genre-preview-thumbnail' : 'genre-preview-cover'"
                    :collection="field.collection"
                    :post="{ images: [{ collection: field.collection, url: draft[field.key] }] }"
                  />
                </div><BaseFormField
                  v-slot="{ control }"
                  :label="`مسیر یا نشانی ${field.title}`"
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
                </BaseFormField><div class="genre-media-actions">
                  <button
                    v-if="draft[field.key] && canIdentity"
                    type="button"
                    class="genre-text-action"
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
            id="genre-panel-seo"
            class="genre-form-card"
            role="tabpanel"
            aria-labelledby="genre-tab-seo"
            tabindex="0"
          >
            <header class="genre-section-heading">
              <span><BaseIcon name="search-normal" /></span><div><h3>اطلاعات سئو</h3><p>{{ seoMethod === 'POST' ? 'برای ثبت سئو، عنوان، توضیحات، کلیدواژه و محتوای صفحه را تکمیل کنید.' : 'عنوان و توضیح این صفحه را در نتایج جست‌وجو تنظیم کنید.' }}</p></div>
            </header><p
              v-if="!canSeo"
              class="genre-permission-note"
            >
              مجوز تغییر سئو و محتوای این ژانر را ندارید.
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
                  placeholder="توضیحی کوتاه و روشن درباره این ژانر"
                />
              </BaseFormField><div class="admin-form-wide">
                <BaseFormField
                  v-slot="{ control }"
                  label="کلیدواژه‌ها"
                  :error="keywordsError"
                  hint="با زدن اینتر یا ویرگول، کلیدواژه‌ها را اضافه کنید."
                >
                  <div class="genre-keyword-input">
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
                  class="genre-keywords"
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
            id="genre-panel-content"
            class="genre-form-card"
            role="tabpanel"
            aria-labelledby="genre-tab-content"
            tabindex="0"
          >
            <header class="genre-section-heading">
              <span><BaseIcon name="note-text" /></span><div><h3>محتوای صفحه ژانر</h3><p>متن معرفی و توضیحات کامل این ژانر را بنویسید.</p></div>
            </header><BaseRichTextEditor
              v-if="contentVisited"
              v-model="draft.html_content"
              profile="landing"
              label="محتوای صفحه ژانر"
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
      </div>
      <footer class="editor-save-bar">
        <div class="editor-save-status">
          <span :class="{ 'is-dirty': unsaved }" /><div><strong>{{ pending ? 'در حال انجام عملیات…' : unsaved ? 'تغییرات ژانر ذخیره نشده‌اند' : 'اطلاعات ژانر آماده است' }}</strong><small>{{ canSave ? 'تغییرات با ذخیره در سامانه ثبت می‌شوند.' : 'مشاهده اطلاعات ژانر' }}</small></div>
        </div><div>
          <BaseButton
            v-if="allowed('list')"
            variant="secondary"
            :disabled="pending"
            @click="$router.push({ name: 'genres' })"
          >
            بازگشت به ژانرها
          </BaseButton><BaseButton
            v-if="canSave"
            type="submit"
            :disabled="pending || (Boolean(genreId) && !unsaved)"
          >
            <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : genreId ? 'ذخیره تغییرات' : 'ساخت ژانر' }}
          </BaseButton>
        </div>
      </footer>
    </form>

    <BaseConfirmDialog
      :open="leaveOpen"
      title="تغییرات ژانر ذخیره نشده‌اند"
      description="با خروج از صفحه، تغییرات ذخیره‌نشده این ژانر کنار گذاشته می‌شوند."
      confirm-label="خروج بدون ذخیره"
      cancel-label="ادامه ویرایش"
      @confirm="resolveLeave(true)"
      @cancel="resolveLeave(false)"
    />
  </div>
</template>
