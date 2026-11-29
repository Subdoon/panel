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
import StreamingChannelEditorSkeleton from '../components/streaming-channels/StreamingChannelEditorSkeleton.vue'
import { useCatalogEditor } from '../composables/useCatalogEditor.js'
import { channelCatalog } from '../services/catalog.js'
import { channelDraft, channelPayload } from '../utils/streamingChannels.js'
import { mergeKeywords } from '../utils/catalogSeo.js'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { channelNumber as number } from '../utils/streamingChannels.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/catalog-editor.css'
import '../styles/streaming-channels.css'

const BaseRichTextEditor = defineAsyncComponent(() => import('../components/base/BaseRichTextEditor.vue'))
const { original, draft, pending, state, recordId: channelId, routeId, allowed, canIdentity, canSeo, seoMethod, dirty, canSave, load, save } = useCatalogEditor(useRoute(), useRouter(), channelCatalog, channelDraft, channelPayload)
usePageLoading(() => state.loading)
const keywordInput = ref(''), keywordError = ref(''), form = ref(null)
const activeTab = ref('identity'), tablist = ref(null)
const contentVisited = ref(false)
watch(activeTab, tab => { if (tab === 'content') contentVisited.value = true })
const tabs = [
  { id: 'identity', label: 'مشخصات شبکه', icon: 'video-play', fields: ['name', 'slug'] },
  { id: 'seo', label: 'سئو', icon: 'search-normal', fields: ['seo'] },
  { id: 'content', label: 'متن معرفی', icon: 'note-text', fields: ['html_content'] },
]
const errorTab = field => tabs.find(tab => tab.fields.some(key => field === key || field.startsWith(`${key}.`)))?.id
const tabErrors = computed(() => Object.keys(state.errors).reduce((counts, field) => {
  const tab = errorTab(field)
  if (tab) counts[tab] = (counts[tab] || 0) + 1
  return counts
}, keywordError.value ? { seo: 1 } : {}))
const unsaved = computed(() => dirty.value || Boolean(keywordInput.value.trim()))
const { leaveOpen, resolveLeave } = useDraftGuard(unsaved, pending)
const keywordsError = computed(() => keywordError.value || Object.entries(state.errors).filter(([key]) => key === 'seo.keywords' || key.startsWith('seo.keywords.')).flatMap(([, value]) => value).join(' '))
const title = computed(() => routeId.value || channelId.value ? canSave.value ? 'ویرایش شبکه' : 'جزئیات شبکه' : 'شبکه جدید')
const seoRequired = computed(() => seoMethod.value === 'POST')
async function selectTab(id, focus = false) {
  activeTab.value = id
  if (focus) {
    await nextTick()
    const button = tablist.value?.querySelector('[aria-selected="true"]')
    button?.focus({ preventScroll: true }); button?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}
function tabKey(event, id) {
  const index = tabs.findIndex(tab => tab.id === id), length = tabs.length
  const next = event.key === 'ArrowLeft' ? (index + 1) % length : event.key === 'ArrowRight' ? (index - 1 + length) % length : event.key === 'Home' ? 0 : event.key === 'End' ? length - 1 : null
  if (next === null) return
  event.preventDefault(); selectTab(tabs[next].id, true)
}
async function revealError() {
  const section = keywordError.value ? 'seo' : Object.keys(state.errors).map(errorTab).find(Boolean)
  if (!section) return
  activeTab.value = section
  await nextTick()
  const panel = form.value?.querySelector(`#channel-panel-${section}`)
  const invalid = panel?.querySelector('[aria-invalid="true"]:is(input, textarea, button, [tabindex])')
    || (section === 'content' && panel?.querySelector('[contenteditable="true"]')) || panel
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
watch(routeId, () => { activeTab.value = 'identity'; keywordInput.value = ''; keywordError.value = '' })
</script>

<template>
  <div class="channel-editor">
    <nav
      class="management-breadcrumb"
      aria-label="مسیر صفحه"
    >
      <RouterLink
        v-if="allowed('list')"
        :to="{ name: 'streaming-channels' }"
      >
        <BaseIcon name="arrow-right-01" />شبکه‌های پخش
      </RouterLink><span>/</span><span>{{ title }}</span>
    </nav>
    <StreamingChannelEditorSkeleton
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
      class="channel-editor-form"
      novalidate
      @submit.prevent="submit"
    >
      <header class="channel-editor-intro">
        <span class="channel-page-symbol"><BaseIcon name="video-play" /></span>
        <div>
          <span class="management-eyebrow">شبکه‌های پخش ساب‌دون</span><h2>
            {{ title }}<template v-if="original">
              · <bdi>{{ original.name }}</bdi>
            </template>
          </h2><p>مشخصات شبکه، سئو و متن معرفی را در تب‌های جداگانه تنظیم کنید.</p>
          <dl
            v-if="original"
            class="channel-editor-meta"
          >
            <div><dt>تعداد پست</dt><dd>{{ number(original.post_count) }}</dd></div><div><dt>تاریخ ایجاد</dt><dd>{{ formatApiDateTime(original.created_at) }}</dd></div><div><dt>آخرین ویرایش</dt><dd>{{ formatApiDateTime(original.updated_at) }}</dd></div>
          </dl>
        </div>
        <span
          v-if="channelId"
          class="channel-id"
        >شناسه <bdi dir="ltr">#{{ channelId }}</bdi><BaseCopyButton
          :value="String(channelId)"
          label="شناسه شبکه"
        /></span>
      </header>
      <p
        v-if="state.partial"
        class="channel-partial-notice"
        role="status"
      >
        <BaseIcon name="info-circle" />مشخصات شبکه ثبت شده است؛ ذخیره سئو و متن معرفی کامل نشد. پیش‌نویس شما حفظ شده است. با ذخیره دوباره، بخش باقی‌مانده ثبت می‌شود.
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
        class="base-card channel-editor-tabs"
        role="tablist"
        aria-label="بخش‌های فرم شبکه"
      >
        <button
          v-for="tab in tabs"
          :id="`channel-tab-${tab.id}`"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          :aria-controls="`channel-panel-${tab.id}`"
          :tabindex="activeTab === tab.id ? 0 : -1"
          @click="selectTab(tab.id)"
          @keydown="tabKey($event, tab.id)"
        >
          <BaseIcon :name="tab.icon" />{{ tab.label }}<span
            v-if="tabErrors[tab.id]"
            class="channel-tab-errors"
            :aria-label="`${number(tabErrors[tab.id])} خطا`"
          >{{ number(tabErrors[tab.id]) }}</span>
        </button>
      </div>
      <div class="channel-editor-main">
        <BaseCard
          v-show="activeTab === 'identity'"
          id="channel-panel-identity"
          class="channel-form-card"
          role="tabpanel"
          aria-labelledby="channel-tab-identity"
          tabindex="0"
        >
          <header class="channel-section-heading">
            <span><BaseIcon name="video-play" /></span><div><h3>مشخصات شبکه</h3><p>نام شبکه یا سرویس پخش و نامک صفحه آن را وارد کنید.</p></div>
          </header>
          <p
            v-if="!canIdentity"
            class="channel-permission-note"
          >
            مشخصات شبکه برای حساب شما فقط قابل مشاهده است.
          </p>
          <fieldset
            class="editor-fieldset admin-form-grid"
            :disabled="pending || !canIdentity"
          >
            <BaseFormField
              v-slot="{ control }"
              label="نام شبکه"
              :error="state.errors.name"
              required
            >
              <input
                v-bind="control"
                v-model="draft.name"
                dir="auto"
                maxlength="255"
                placeholder="مثلاً Netflix یا HBO"
                autocomplete="off"
              />
            </BaseFormField>
            <BaseSlugField
              v-model="draft.slug"
              :title="draft.name"
              :max-length="255"
              :disabled="pending || !canIdentity"
              :readonly="!canIdentity"
              :error="[state.errors.slug].flat().filter(Boolean).join(' ')"
              hint="نامک باید در میان شبکه‌ها یکتا باشد."
            />
          </fieldset>
          <p
            v-if="!channelId"
            class="channel-helper"
          >
            <BaseIcon name="info-circle" />برای ساخت شبکه، تکمیل مشخصات کافی است؛ سئو و متن معرفی را می‌توانید بعداً اضافه کنید.
          </p>
        </BaseCard>
        <BaseCard
          v-show="activeTab === 'seo'"
          id="channel-panel-seo"
          class="channel-form-card"
          role="tabpanel"
          aria-labelledby="channel-tab-seo"
          tabindex="0"
        >
          <header class="channel-section-heading">
            <span><BaseIcon name="search-normal" /></span><div><h3>اطلاعات سئو</h3><p>عنوان و توضیح صفحه شبکه در نتایج جست‌وجو.</p></div>
          </header>
          <p
            v-if="!canSeo"
            class="channel-permission-note"
          >
            اطلاعات سئو و متن معرفی برای حساب شما فقط قابل مشاهده است.
          </p>
          <p
            v-else-if="seoRequired"
            class="channel-helper"
          >
            برای ثبت اولیه سئو، عنوان، توضیحات، دست‌کم یک کلیدواژه و متن معرفی را با هم تکمیل کنید.
          </p>
          <fieldset
            class="editor-fieldset admin-form-grid"
            :disabled="pending || !canSeo"
          >
            <BaseFormField
              v-slot="{ control }"
              class="admin-form-wide"
              label="عنوان سئو"
              :error="state.errors['seo.title']"
              :required="seoRequired"
              hint="عنوان روشن و مرتبط با محتوای این شبکه بنویسید."
            >
              <input
                v-bind="control"
                v-model="draft.seo.title"
                maxlength="255"
                placeholder="عنوان صفحه شبکه در موتورهای جست‌وجو"
              />
            </BaseFormField>
            <BaseFormField
              v-slot="{ control }"
              class="admin-form-wide"
              label="توضیحات سئو"
              :error="state.errors['seo.description']"
              :required="seoRequired"
              :hint="`${number(draft.seo.description.length)} از ۵۰۰ نویسه`"
            >
              <textarea
                v-bind="control"
                v-model="draft.seo.description"
                rows="4"
                maxlength="500"
                placeholder="خلاصه‌ای کوتاه و مفید درباره محتوای این شبکه"
              />
            </BaseFormField>
            <BaseFormField
              v-slot="{ control }"
              class="admin-form-wide"
              label="کلیدواژه‌ها"
              :error="keywordsError"
              :required="seoRequired"
              hint="با Enter یا ویرگول اضافه کنید؛ هر کلیدواژه حداکثر ۱۰۰ نویسه."
            >
              <div class="channel-keyword-input">
                <input
                  v-bind="control"
                  v-model="keywordInput"
                  placeholder="کلیدواژه را بنویسید…"
                  @keydown="keywordKey"
                /><BaseButton
                  variant="secondary"
                  :disabled="pending || !canSeo || !keywordInput.trim()"
                  @click="addKeywords"
                >
                  <BaseIcon name="add" />افزودن
                </BaseButton>
              </div>
              <ul
                v-if="draft.seo.keywords.length"
                class="channel-keywords"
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
            </BaseFormField>
            <BaseFormField
              v-slot="{ control }"
              class="admin-form-wide"
              label="نشانی اصلی صفحه"
              :error="state.errors['seo.canonical_url']"
              hint="اختیاری؛ نشانی کامل صفحه‌ای که موتور جست‌وجو باید به‌عنوان نسخه اصلی بشناسد."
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
          id="channel-panel-content"
          class="channel-form-card"
          role="tabpanel"
          aria-labelledby="channel-tab-content"
          tabindex="0"
        >
          <header class="channel-section-heading">
            <span><BaseIcon name="note-text" /></span><div><h3>متن معرفی شبکه</h3><p>توضیحات کامل صفحه شبکه را بنویسید و قالب‌بندی کنید.</p></div>
          </header>
          <BaseRichTextEditor
            v-if="contentVisited"
            v-model="draft.html_content"
            profile="landing"
            label="متن معرفی شبکه"
            :disabled="pending || !canSeo"
          />
          <p
            v-if="state.errors.html_content"
            class="field-error"
            role="alert"
          >
            {{ [state.errors.html_content].flat().join(' ') }}
          </p>
        </BaseCard>
      </div>
      <footer class="editor-save-bar">
        <div class="editor-save-status">
          <span :class="{ 'is-dirty': unsaved }" /><div><strong>{{ pending ? 'در حال ذخیره…' : unsaved ? 'تغییرات شبکه ذخیره نشده‌اند' : 'اطلاعات شبکه آماده است' }}</strong><small>{{ canSave ? 'برای ثبت نهایی، دکمه ذخیره را بزنید.' : 'مشاهده اطلاعات شبکه' }}</small></div>
        </div>
        <div>
          <BaseButton
            v-if="allowed('list')"
            variant="secondary"
            :disabled="pending"
            @click="$router.push({ name: 'streaming-channels' })"
          >
            بازگشت به فهرست
          </BaseButton><BaseButton
            v-if="canSave"
            type="submit"
            :disabled="pending || (Boolean(channelId) && !unsaved)"
          >
            <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : channelId ? 'ذخیره تغییرات' : 'ساخت شبکه' }}
          </BaseButton>
        </div>
      </footer>
    </form>
    <BaseConfirmDialog
      :open="leaveOpen"
      title="تغییرات شبکه ذخیره نشده‌اند"
      description="با خروج از صفحه، تغییرات ذخیره‌نشده کنار گذاشته می‌شوند."
      confirm-label="خروج بدون ذخیره"
      cancel-label="ادامه ویرایش"
      @confirm="resolveLeave(true)"
      @cancel="resolveLeave(false)"
    />
  </div>
</template>
