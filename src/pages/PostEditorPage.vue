<script setup>
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseFormField from '../components/base/BaseFormField.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BaseIdSelect from '../components/base/BaseIdSelect.vue'
import BaseSlugField from '../components/base/BaseSlugField.vue'
import BaseCheckbox from '../components/base/BaseCheckbox.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import PostEditorSkeleton from '../components/posts/PostEditorSkeleton.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import PostEngagement from '../components/posts/PostEngagement.vue'
import PostSeasonsPanel from '../components/posts/PostSeasonsPanel.vue'
import PostSubtitleRefresh from '../components/posts/PostSubtitleRefresh.vue'
import PostContentReview from '../components/posts/PostContentReview.vue'
import PostSeoReviewButton from '../components/posts/PostSeoReviewButton.vue'
import PostVisual from '../components/posts/PostVisual.vue'
import CatalogImagePickerDialog from '../components/images/CatalogImagePickerDialog.vue'
import PostStatusBadge from '../components/posts/PostStatusBadge.vue'
import PostRelationField from '../components/posts/PostRelationField.vue'
import PostCastField from '../components/posts/PostCastField.vue'
import { usePostEditor } from '../composables/usePostEditor.js'
import { usePostCatalog } from '../composables/usePostCatalog.js'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { postFlagOptions, postRelationOptions, streamingStatuses, streamingDays, runtimeMinutes, runtimeSeconds, postKeywords } from '../utils/postEditor.js'
import { postNumber, postStatuses, postTypes } from '../utils/posts.js'
import { formatApiDateTime } from '../utils/dates.js'
import { canAccess } from '../utils/permissions.js'
import { adminPermissions } from '../services/adminSession.js'
import { seasonPermissions } from '../services/postSeasons.js'
import { refreshPostSubtitlesPermission } from '../services/posts.js'
import { postContentPermissions } from '../services/postContent.js'
import { postSeoPermissions } from '../services/postSeo.js'
import { canUseCatalogImages } from '../services/catalogImages.js'
import '../styles/management.css'
import '../styles/post-editor.css'
import '../styles/post-cast.css'

const { original, draft, dirty, pending: saving, refreshing, state, canCore, canAge, canRelation, canSave, canRefresh, postId, load, save, refreshFromImdb } = usePostEditor(useRoute(), useRouter())
usePageLoading(() => state.loading)
const BaseRichTextEditor = defineAsyncComponent(() => import('../components/base/BaseRichTextEditor.vue'))
const seasonPending = ref(false)
const mediaPending = ref(false)
const pending = computed(() => saving.value || seasonPending.value || mediaPending.value)
const { leaveOpen, resolveLeave } = useDraftGuard(dirty, pending)
const section = ref('identity'), form = ref(null)
const canSeeSeasons = computed(() => ['tv_show', 'mini_series'].includes(original.value?.post_type) && canAccess(adminPermissions.value, seasonPermissions.list))
const sections = computed(() => [
  { key: 'identity', label: 'اطلاعات اصلی', icon: 'monitor' },
  { key: 'story', label: 'داستان و جزئیات', icon: 'note-text' },
  ...(canSeeSeasons.value ? [{ key: 'seasons', label: 'فصل‌ها و زیرنویس', icon: 'task' }] : []),
  { key: 'media', label: 'تصاویر', icon: 'gallery' },
  { key: 'relations', label: 'دسته‌بندی و عوامل', icon: 'category' },
  { key: 'seo', label: 'سئو و اطلاع‌رسانی', icon: 'global' },
])
watch(canSeeSeasons, visible => { if (!visible && section.value === 'seasons') section.value = 'identity' })
async function openSeasons() {
  section.value = 'seasons'
  await nextTick()
  form.value?.querySelector('[aria-controls="editor-seasons"]')?.focus()
}
const mediaFields = [{ key: 'thumbnail_path', collection: 'post_thumbnail', kind: 'thumbnail', label: 'پوستر محتوا', hint: 'تصویر عمودی برای کارت‌ها و فهرست‌ها' }, { key: 'cover_path', collection: 'post_cover', kind: 'cover', label: 'کاور محتوا', hint: 'تصویر عریض برای معرفی محتوا' }]
const imagePicker = ref(null)
const canPickImage = computed(() => canCore.value && (canUseCatalogImages('list') || canUseCatalogImages('add')))
function changeImage(field, url) {
  draft.value.meta[field.key] = url
  delete state.errors['meta.' + field.key]
}
function selectImage(image) {
  if (imagePicker.value && canPickImage.value) changeImage(imagePicker.value, image.url)
  imagePicker.value = null
}
watch(postId, () => { imagePicker.value = null })
const canFlags = computed(() => canSave.value && canAccess(adminPermissions.value, 'PATCH /api/admin/posts/{post}'))
const minuteInput = ref('')
watch(() => draft.value.meta.runtime_seconds, value => { if (runtimeSeconds(minuteInput.value) !== String(value)) minuteInput.value = runtimeMinutes(value) }, { immediate: true })
const minutes = computed({ get: () => minuteInput.value, set: value => { minuteInput.value = value; draft.value.meta.runtime_seconds = runtimeSeconds(value) } })
const keywords = computed(() => postKeywords(draft.value.meta.seo_keywords))
function removeKeyword(index) { draft.value.meta.seo_keywords = keywords.value.filter((_, i) => i !== index).join('، ') }
const canList = computed(() => canAccess(adminPermissions.value, 'GET /api/admin/posts'))
const ageCatalog = usePostCatalog('age-ratings')
const ageOptions = computed(() => [...new Map([...(original.value?.age_rating ? [original.value.age_rating] : []), ...ageCatalog.state.items].map(item => [String(item.id), { value: String(item.id), label: item.name }])).values()])
const checklist = computed(() => [{ label: 'عنوان محتوا', done: Boolean(draft.value.title.trim()) }, { label: 'عنوان فارسی', done: Boolean(draft.value.title_fa.trim()) }, { label: 'خلاصه داستان', done: Boolean(draft.value.meta.persian_plot.trim()) }, { label: 'توضیحات موتور جست‌وجو', done: Boolean(draft.value.meta.seo_description.trim()) }])
const completed = computed(() => checklist.value.filter(item => item.done).length)
function fieldSection(key) {
  if (key.startsWith('relations.')) return 'relations'
  if (['meta.thumbnail_path', 'meta.cover_path'].includes(key)) return 'media'
  if (key.startsWith('meta.seo_') || key.startsWith('seo.') || ['meta.update_info', 'meta.canonical'].includes(key)) return 'seo'
  return key === 'flags' || key.startsWith('flags.') || key.startsWith('fast_meta.streaming_') || ['meta.content', 'meta.persian_plot', 'meta.english_plot'].includes(key) ? 'story' : 'identity'
}
function sectionErrors(key) { return Object.keys(state.errors).filter(field => fieldSection(field) === key).length }
async function submit() {
  if (pending.value) return
  await save()
  const first = Object.keys(state.errors)[0]
  if (!first) return
  section.value = fieldSection(first)
  await nextTick()
  const invalid = form.value?.querySelector('[aria-invalid="true"]')
  invalid?.scrollIntoView({ block: 'center' }); invalid?.focus({ preventScroll: true })
}
async function refresh() {
  if (pending.value) return
  await refreshFromImdb()
  if (state.errors.imdb_id) { section.value = 'identity'; await nextTick(); form.value?.querySelector('[aria-invalid="true"]')?.focus() }
}
</script>

<template>
  <div class="post-editor-page">
    <nav
      class="management-breadcrumb"
      aria-label="مسیر صفحه"
    >
      <RouterLink
        v-if="canList"
        to="/posts"
      >
        <BaseIcon name="arrow-right-01" />کتابخانه پست‌ها
      </RouterLink><span>/</span><span>{{ postId ? 'ویرایش پست' : 'پست جدید' }}</span>
    </nav>
    <PostEditorSkeleton
      v-if="state.loading"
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
      class="post-editor-form"
      novalidate
      @submit.prevent="submit"
    >
      <header class="editor-intro">
        <div class="editor-intro-symbol">
          <BaseIcon name="edit" />
        </div>
        <div><h2>{{ postId ? (draft.title_fa || draft.title) : 'افزودن پست به آرشیو' }}</h2><p>{{ postId ? 'مشخصات، عوامل و وضعیت انتشار پست را مدیریت کنید.' : 'از مشخصات اصلی شروع کنید و محتوا را برای انتشار آماده کنید.' }}</p></div>
        <PostStatusBadge :status="draft.status" />
      </header>
      <div class="editor-workspace">
        <BaseCard class="editor-main">
          <nav
            class="editor-section-nav"
            aria-label="بخش‌های ویرایش پست"
          >
            <button
              v-for="item in sections"
              :key="item.key"
              type="button"
              :aria-pressed="section === item.key"
              :aria-controls="`editor-${item.key}`"
              @click="section = item.key"
            >
              <BaseIcon :name="item.icon" /><span>{{ item.label }}</span><small v-if="sectionErrors(item.key)">{{ postNumber(sectionErrors(item.key)) }}</small>
            </button>
          </nav>
          <div
            v-if="state.saveNotice"
            class="editor-save-notice"
            role="status"
          >
            {{ state.saveNotice }}
          </div>
          <div
            v-if="Object.keys(state.errors).length"
            class="editor-errors"
            role="alert"
          >
            <BaseIcon name="info-circle" /><div>
              <strong>{{ state.saveNotice ? 'موارد ذخیره‌نشده را بررسی کنید.' : 'ذخیره انجام نشد؛ این موارد را بررسی کنید.' }}</strong><p
                v-for="(error, key) in state.errors"
                :key="key"
              >
                {{ Array.isArray(error) ? error.join(' ') : error }}
              </p>
            </div>
          </div>
          <fieldset
            :disabled="pending"
            class="editor-fieldset"
          >
            <PostSeasonsPanel
              v-if="canSeeSeasons && section === 'seasons'"
              id="editor-seasons"
              :key="postId"
              :post-id="postId"
              @pending="seasonPending = $event"
            />
            <section
              v-show="section === 'identity'"
              id="editor-identity"
              class="editor-section"
              aria-label="اطلاعات اصلی"
            >
              <div class="editor-section-heading">
                <h3>عنوان و نوع محتوا</h3>
              </div>
              <div class="admin-form-grid">
                <BaseFormField
                  v-slot="{ control }"
                  label="عنوان اصلی"
                  :error="state.errors.title"
                  required
                >
                  <input
                    v-bind="control"
                    v-model="draft.title"
                    :disabled="!canCore"
                    dir="auto"
                    maxlength="255"
                    placeholder="عنوان فیلم یا سریال"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="عنوان فارسی"
                  :error="state.errors.title_fa"
                >
                  <input
                    v-bind="control"
                    v-model="draft.title_fa"
                    :disabled="!canCore"
                    maxlength="255"
                    placeholder="نام فارسی محتوا"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="نام در زبان اصلی"
                  :error="state.errors.title_original"
                >
                  <input
                    v-bind="control"
                    v-model="draft.title_original"
                    :disabled="!canCore"
                    dir="auto"
                    maxlength="255"
                    placeholder="در صورت تفاوت با عنوان اصلی"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="نوع محتوا"
                  :error="state.errors.post_type"
                  required
                >
                  <BaseSelect
                    v-bind="control"
                    v-model="draft.post_type"
                    :disabled="pending || !canCore"
                    :options="postTypes"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="نام‌های جایگزین برای جست‌وجو"
                  class="admin-form-wide"
                  hint="هر نام را در یک سطر وارد کنید. حداکثر ۳۰ نام."
                  :error="Object.entries(state.errors).filter(([key]) => key === 'search_aliases' || key.startsWith('search_aliases.')).flatMap(([, value]) => value).join(' ')"
                >
                  <textarea
                    v-bind="control"
                    v-model="draft.search_aliases"
                    :disabled="!canCore"
                    dir="auto"
                    rows="3"
                  />
                </BaseFormField>
                <BaseSlugField
                  v-model="draft.slug"
                  class="admin-form-wide"
                  :title="draft.title"
                  :max-length="255"
                  :disabled="pending || !canCore"
                  :error="Array.isArray(state.errors.slug) ? state.errors.slug.join(' ') : state.errors.slug || ''"
                />
              </div>
              <div class="editor-section-heading editor-section-divider">
                <h3>مشخصات و امتیاز</h3><p>سال‌ها میلادی هستند. مدت زمان را بر حسب دقیقه وارد کنید.</p>
              </div>
              <div class="admin-form-grid">
                <BaseFormField
                  v-slot="{ control }"
                  label="سال انتشار"
                  :error="state.errors.release_year"
                >
                  <input
                    v-bind="control"
                    v-model="draft.release_year"
                    :disabled="!canCore"
                    dir="ltr"
                    inputmode="numeric"
                    maxlength="4"
                    placeholder="2026"
                  />
                </BaseFormField>
                <BaseFormField
                  v-if="draft.post_type !== 'movie'"
                  v-slot="{ control }"
                  label="سال پایان"
                  :error="state.errors['meta.release_end_year']"
                >
                  <input
                    v-bind="control"
                    v-model="draft.meta.release_end_year"
                    :disabled="!canCore"
                    dir="ltr"
                    inputmode="numeric"
                    maxlength="4"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="تاریخ انتشار میلادی"
                  :error="state.errors['meta.release_date']"
                  hint="روز دقیق انتشار، مانند 2026-01-20"
                >
                  <input
                    v-bind="control"
                    v-model="draft.meta.release_date"
                    :disabled="!canCore"
                    type="text"
                    placeholder="2026-01-20"
                    dir="ltr"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="شناسه IMDb"
                  :error="state.errors.imdb_id"
                >
                  <input
                    v-bind="control"
                    v-model="draft.imdb_id"
                    :disabled="!canCore"
                    dir="ltr"
                    maxlength="32"
                    placeholder="tt1234567"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="امتیاز IMDb"
                  :error="state.errors.imdb_rate"
                  hint="عددی بین صفر تا ۱۰"
                >
                  <input
                    v-bind="control"
                    v-model="draft.imdb_rate"
                    :disabled="!canCore"
                    dir="ltr"
                    inputmode="decimal"
                    placeholder="8.5"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="مدت زمان (دقیقه)"
                  :error="state.errors['meta.runtime_seconds']"
                >
                  <input
                    v-bind="control"
                    v-model="minutes"
                    :disabled="!canCore"
                    dir="ltr"
                    inputmode="decimal"
                    placeholder="120"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="تعداد رأی IMDb"
                  :error="state.errors['fast_meta.imdb_rating_count']"
                  hint="این مقدار ممکن است با دریافت خودکار IMDb به‌روز شود."
                >
                  <input
                    v-bind="control"
                    v-model="draft.fast_meta.imdb_rating_count"
                    :disabled="!canCore"
                    dir="ltr"
                    inputmode="numeric"
                    placeholder="100000"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="رتبه برتر"
                  :error="state.errors['fast_meta.top_ranking']"
                >
                  <input
                    v-bind="control"
                    v-model="draft.fast_meta.top_ranking"
                    :disabled="!canCore"
                    dir="ltr"
                    inputmode="numeric"
                    placeholder="250"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  label="رده سنی"
                  :error="state.errors.age_rating_id"
                  hint="رده را جست‌وجو کنید یا شناسه را دستی وارد کنید."
                >
                  <BaseIdSelect
                    v-bind="control"
                    v-model="draft.age_rating_id"
                    aria-label="رده سنی"
                    :disabled="pending || !canAge"
                    :options="[{ value: '', label: 'بدون رده سنی' }, ...ageOptions]"
                    searchable
                    remote
                    :loading="ageCatalog.state.loading"
                    :error="ageCatalog.state.error"
                    :has-more="ageCatalog.state.page < ageCatalog.state.lastPage"
                    :search-query="ageCatalog.state.query"
                    @open="ageCatalog.open"
                    @search="ageCatalog.search"
                    @search-submit="ageCatalog.load()"
                    @load-more="ageCatalog.load({ more: true })"
                    @retry="ageCatalog.load()"
                  />
                </BaseFormField>
              </div>
            </section>
            <section
              v-show="section === 'story'"
              id="editor-story"
              class="editor-section"
              aria-label="داستان و جزئیات"
            >
              <div class="editor-section-heading">
                <h3>خلاصه داستان و معرفی اثر</h3>
              </div>
              <div class="admin-form-grid">
                <BaseFormField
                  v-slot="{ control }"
                  class="admin-form-wide"
                  label="خلاصه داستان فارسی"
                  :error="state.errors['meta.persian_plot']"
                >
                  <textarea
                    v-bind="control"
                    v-model="draft.meta.persian_plot"
                    :disabled="!canCore"
                    rows="5"
                    placeholder="داستان از جایی شروع می‌شود که…"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  class="admin-form-wide"
                  label="خلاصه داستان انگلیسی"
                  :error="state.errors['meta.english_plot']"
                >
                  <textarea
                    v-bind="control"
                    v-model="draft.meta.english_plot"
                    :disabled="!canCore"
                    dir="ltr"
                    rows="4"
                  />
                </BaseFormField>
                <PostContentReview
                  v-if="section === 'story' && original && ['published', 'coming_soon'].includes(original.status) && (canAccess(adminPermissions, postContentPermissions.status) || canAccess(adminPermissions, postContentPermissions.review))"
                  :key="postId"
                  :post-id="postId"
                  :can-read="canAccess(adminPermissions, postContentPermissions.status)"
                  :can-request="canAccess(adminPermissions, postContentPermissions.review)"
                  :disabled="pending"
                />
                <div class="admin-form-wide">
                  <BaseRichTextEditor
                    v-if="section === 'story'"
                    v-model="draft.meta.content"
                    profile="landing"
                    :disabled="pending || !canCore"
                    label="متن کامل و معرفی محتوا"
                  />
                </div>
              </div>
              <template v-if="draft.post_type !== 'movie'">
                <div class="editor-section-heading editor-section-divider">
                  <h3>برنامه پخش</h3><p>وضعیت و روز پخش سریال را مشخص کنید.</p>
                </div><div class="admin-form-grid">
                  <BaseFormField
                    v-slot="{ control }"
                    label="وضعیت پخش"
                    :error="state.errors['fast_meta.streaming_status']"
                  >
                    <BaseSelect
                      v-bind="control"
                      v-model="draft.fast_meta.streaming_status"
                      :disabled="pending || !canCore"
                      :options="[{ value: '', label: 'تعیین نشده' }, ...streamingStatuses]"
                    />
                  </BaseFormField><BaseFormField
                    v-slot="{ control }"
                    label="روز پخش"
                    :error="state.errors['fast_meta.streaming_day']"
                  >
                    <BaseSelect
                      v-bind="control"
                      v-model="draft.fast_meta.streaming_day"
                      :disabled="pending || !canCore"
                      :options="[{ value: '', label: 'تعیین نشده' }, ...streamingDays, ...(!streamingDays.some(item => item.value === draft.fast_meta.streaming_day) && draft.fast_meta.streaming_day ? [{ value: draft.fast_meta.streaming_day, label: draft.fast_meta.streaming_day }] : [])]"
                    />
                  </BaseFormField>
                </div>
              </template>
              <template v-if="postId || canFlags">
                <div class="editor-section-heading editor-section-divider">
                  <h3>ویژگی‌های محتوا</h3><p>ویژگی‌هایی که در فهرست محتوا نمایش داده می‌شوند.</p>
                </div><div class="editor-flags">
                  <BaseCheckbox
                    v-for="flag in postFlagOptions"
                    :key="flag.key"
                    v-model="draft.flags[flag.key]"
                    :disabled="pending || !canFlags"
                  >
                    {{ flag.label }}
                  </BaseCheckbox>
                </div>
                <p
                  v-if="Object.keys(state.errors).some(key => key === 'flags' || key.startsWith('flags.'))"
                  class="field-error"
                  role="alert"
                >
                  {{ Object.entries(state.errors).filter(([key]) => key === 'flags' || key.startsWith('flags.')).flatMap(([, error]) => error).join(' ') }}
                </p>
              </template>
            </section>
            <section
              v-show="section === 'media'"
              id="editor-media"
              class="editor-section"
              aria-label="تصاویر محتوا"
            >
              <div class="editor-section-heading">
                <h3>پوستر و کاور</h3><p>تصویر را از گالری انتخاب کنید یا تصویر تازه‌ای اضافه کنید. انتخاب شما با ذخیرهٔ پست ثبت می‌شود.</p>
              </div>
              <div class="editor-media-grid">
                <div
                  v-for="field in mediaFields"
                  :key="field.key"
                  class="editor-media-item"
                >
                  <div
                    class="editor-media-preview"
                    :class="{ 'is-poster': field.key === 'thumbnail_path' }"
                  >
                    <PostVisual
                      :collection="field.collection"
                      :post="draft"
                    />
                  </div>
                  <BaseFormField
                    v-slot="{ control }"
                    :label="field.label"
                    :error="state.errors[`meta.${field.key}`]"
                    :hint="field.hint"
                  >
                    <div class="editor-media-actions">
                      <BaseButton
                        v-if="canPickImage"
                        v-bind="control"
                        :disabled="pending"
                        variant="secondary"
                        @click="imagePicker = field"
                      >
                        <BaseIcon name="gallery" />{{ draft.meta[field.key] ? 'تغییر تصویر' : 'انتخاب تصویر' }}
                      </BaseButton>
                      <BaseButton
                        v-if="canCore && draft.meta[field.key]"
                        variant="secondary"
                        :disabled="pending"
                        :aria-label="'برداشتن ' + field.label"
                        @click="changeImage(field, '')"
                      >
                        برداشتن
                      </BaseButton>
                      <small v-if="canCore && !canPickImage">برای انتخاب تصویر، مجوز گالری لازم است.</small>
                    </div>
                  </BaseFormField>
                </div>
              </div>
            </section>
            <section
              v-show="section === 'relations'"
              id="editor-relations"
              class="editor-section"
              aria-label="دسته‌بندی و عوامل"
            >
              <div class="editor-section-heading">
                <h3>دسته‌بندی و عوامل اثر</h3><p>ژانرها، کشورها، زبان‌ها، شبکه‌های پخش و عوامل را به محتوا متصل کنید. نام نقش و تعداد قسمت حضور هر عامل نیز قابل ثبت است.</p>
              </div>
              <div
                class="editor-relations editor-taxonomy-grid"
              >
                <PostRelationField
                  v-for="relation in postRelationOptions.filter(item => item.key !== 'cast')"
                  :key="`${postId}-${relation.key}`"
                  v-model="draft.relations[relation.key]"
                  :relation="relation"
                  :errors="state.errors"
                  :disabled="pending"
                  :editable="canRelation(relation.key)"
                  :removable="canRelation(relation.key, true)"
                />
              </div>
              <PostCastField
                v-model="draft.relations.cast"
                :errors="state.errors"
                :disabled="pending"
                :editable="canRelation('cast')"
                :removable="canRelation('cast', true)"
                :series="draft.post_type !== 'movie'"
              />
            </section>
            <section
              v-show="section === 'seo'"
              id="editor-seo"
              class="editor-section"
              aria-label="سئو و اطلاع‌رسانی"
            >
              <div class="editor-section-heading">
                <h3>اطلاعات صفحه در موتورهای جست‌وجو</h3>
              </div>
              <div class="admin-form-grid">
                <PostSeoReviewButton
                  v-if="original && ['published', 'coming_soon'].includes(original.status) && canAccess(adminPermissions, postSeoPermissions.review)"
                  :key="postId"
                  :post-id="postId"
                  :disabled="pending"
                />
                <BaseFormField
                  v-slot="{ control }"
                  class="admin-form-wide"
                  label="نشانی مرجع محتوا"
                  :error="state.errors['meta.canonical']"
                  hint="نشانی مرجع اثر، در صورت وجود؛ نشانی سئوی صفحه در فیلد جداگانه پایین قرار دارد."
                >
                  <input
                    v-bind="control"
                    v-model="draft.meta.canonical"
                    :disabled="!canCore"
                    dir="ltr"
                    placeholder="https://…"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  class="admin-form-wide"
                  label="عنوان موتور جست‌وجو"
                  :error="state.errors['meta.seo_title']"
                  :hint="`${postNumber(draft.meta.seo_title.length)} از ۲۵۵ نویسه`"
                >
                  <input
                    v-bind="control"
                    v-model="draft.meta.seo_title"
                    :disabled="!canCore"
                    maxlength="255"
                    :placeholder="draft.title_fa || draft.title || 'عنوان صفحه در نتایج جست‌وجو'"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  class="admin-form-wide"
                  label="توضیحات موتور جست‌وجو"
                  :error="state.errors['meta.seo_description']"
                  :hint="`${postNumber(draft.meta.seo_description.length)} از ۵۰۰ نویسه`"
                >
                  <textarea
                    v-bind="control"
                    v-model="draft.meta.seo_description"
                    :disabled="!canCore"
                    rows="4"
                    maxlength="500"
                  />
                </BaseFormField>
                <BaseFormField
                  v-slot="{ control }"
                  class="admin-form-wide"
                  label="کلمات کلیدی"
                  :error="state.errors['meta.seo_keywords']"
                  hint="کلمات را با ویرگول جدا کنید."
                >
                  <input
                    v-bind="control"
                    v-model="draft.meta.seo_keywords"
                    :disabled="!canCore"
                    placeholder="سینما، فیلم، سریال"
                    @keydown.enter.prevent
                  />
                </BaseFormField>
                <ul
                  v-if="keywords.length"
                  class="editor-relation-chips admin-form-wide"
                  aria-label="کلمات کلیدی انتخاب‌شده"
                >
                  <li
                    v-for="(keyword, index) in keywords"
                    :key="index"
                  >
                    <span>{{ keyword }}</span><button
                      type="button"
                      :disabled="pending || !canCore"
                      :aria-label="`حذف کلمه کلیدی ${keyword}`"
                      @click="removeKeyword(index)"
                    >
                      <BaseIcon name="close-circle" />
                    </button>
                  </li>
                </ul>
                <BaseFormField
                  v-slot="{ control }"
                  class="admin-form-wide"
                  label="نشانی اصلی صفحه (Canonical)"
                  :error="state.errors['meta.seo_canonical_url']"
                >
                  <input
                    v-bind="control"
                    v-model="draft.meta.seo_canonical_url"
                    :disabled="!canCore"
                    dir="ltr"
                    maxlength="2048"
                    placeholder="https://…"
                  />
                </BaseFormField>
              </div>
              <div class="editor-section-heading editor-section-divider">
                <h3>اطلاع‌رسانی به‌روزرسانی</h3><p>آخرین تغییر مرتبط با این عنوان را کوتاه بنویسید.</p>
              </div>
              <BaseFormField
                v-slot="{ control }"
                label="متن به‌روزرسانی"
                :error="state.errors['meta.update_info']"
                :hint="`${postNumber(draft.meta.update_info.length)} از ۲۵۵ نویسه؛ تک‌خطی`"
              >
                <input
                  v-bind="control"
                  v-model="draft.meta.update_info"
                  :disabled="!canCore"
                  type="text"
                  maxlength="255"
                  placeholder="مثلاً: قسمت جدید با زیرنویس فارسی اضافه شد."
                />
              </BaseFormField>
            </section>
          </fieldset>
        </BaseCard>
        <aside
          class="editor-aside"
          aria-label="انتشار و عملیات پست"
        >
          <BaseCard class="editor-publish">
            <div class="editor-aside-heading">
              <BaseIcon name="shield-tick" /><h3>وضعیت انتشار</h3>
            </div><BaseSelect
              v-model="draft.status"
              aria-label="وضعیت انتشار پست"
              :aria-invalid="Boolean(state.errors.status)"
              :disabled="pending || !canCore"
              :options="postStatuses"
            /><p
              v-if="state.errors.status"
              class="field-error"
              role="alert"
            >
              {{ Array.isArray(state.errors.status) ? state.errors.status.join(' ') : state.errors.status }}
            </p><p>وضعیت انتخاب‌شده پس از ذخیره اعمال می‌شود.</p><div class="editor-completeness">
              <span>آمادگی محتوای پست</span><strong>{{ postNumber(completed) }} از ۴</strong><progress
                :value="completed"
                max="4"
                aria-label="آمادگی محتوای پست"
              />
            </div><ul class="editor-checklist">
              <li
                v-for="item in checklist"
                :key="item.label"
                :class="{ 'is-done': item.done }"
              >
                <BaseIcon :name="item.done ? 'tick-circle' : 'clock-bulk'" />{{ item.label }}
              </li>
            </ul><p class="editor-checklist-note">
              این فهرست راهنماست و شرط انتشار نیست.
            </p>
          </BaseCard>

          <PostEngagement
            v-if="postId"
            :post-id="postId"
          />
          <BaseButton
            v-if="canSeeSeasons && section !== 'seasons'"
            variant="secondary"
            :disabled="pending"
            @click="openSeasons"
          >
            مدیریت فصل‌های زیرنویس
          </BaseButton>
          <PostSubtitleRefresh
            v-if="original && canAccess(adminPermissions, refreshPostSubtitlesPermission)"
            :key="original.id"
            :post-id="original.id"
            :disabled="pending"
          />
          <BaseCard
            v-if="canRefresh"
            class="editor-imdb-action"
          >
            <h3>تکمیل اطلاعات از IMDb</h3>
            <p>امتیاز، تعداد رأی، تصویر و عوامل به‌روز می‌شوند. تغییرات ذخیره‌نشده فرم حفظ می‌شوند.</p>
            <BaseButton
              variant="secondary"
              :disabled="pending"
              @click="refresh"
            >
              {{ refreshing ? 'در حال دریافت از IMDb…' : 'به‌روزرسانی از IMDb' }}
            </BaseButton>
          </BaseCard>
        </aside>
      </div>
      <footer class="editor-save-bar">
        <div class="editor-save-status">
          <span :class="{ 'is-dirty': dirty }" /><div><strong>{{ refreshing ? 'در حال دریافت از IMDb…' : pending ? 'در حال انجام عملیات…' : dirty ? 'تغییرات ذخیره‌نشده دارید' : postId ? 'همه تغییرات ذخیره شده‌اند' : 'آماده ساخت پست جدید' }}</strong><small v-if="original?.updated_at">آخرین ویرایش: {{ formatApiDateTime(original.updated_at) }}</small></div>
        </div><div>
          <BaseButton
            v-if="canList"
            variant="secondary"
            :disabled="pending"
            @click="$router.push('/posts')"
          >
            بازگشت
          </BaseButton><BaseButton
            v-if="canSave"
            type="submit"
            :disabled="pending || !canSave || (Boolean(postId) && !dirty)"
          >
            <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : postId ? 'ذخیره تغییرات' : 'ساخت پست' }}
          </BaseButton>
        </div>
      </footer>
    </form>
    <CatalogImagePickerDialog
      :open="Boolean(imagePicker)"
      :kind="imagePicker?.kind || 'cover'"
      :title="imagePicker?.label || 'انتخاب تصویر'"
      @select="selectImage"
      @close="imagePicker = null"
      @pending="mediaPending = $event"
    />
    <BaseConfirmDialog
      :open="leaveOpen"
      title="تغییرات هنوز ذخیره نشده‌اند"
      description="با خروج از این صفحه، تغییرات این پست کنار گذاشته می‌شوند."
      confirm-label="خروج بدون ذخیره"
      cancel-label="ادامه ویرایش"
      @confirm="resolveLeave(true)"
      @cancel="resolveLeave(false)"
    />
  </div>
</template>
