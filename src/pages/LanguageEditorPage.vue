<script setup>
import { computed, nextTick, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BaseCard from '../components/base/BaseCard.vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseFormField from '../components/base/BaseFormField.vue'
import BaseSlugField from '../components/base/BaseSlugField.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import LanguageEditorSkeleton from '../components/languages/LanguageEditorSkeleton.vue'
import { useLanguageEditor } from '../composables/useLanguageEditor.js'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { languageMetadata, languageNumber } from '../utils/languages.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/management.css'
import '../styles/catalog-editor.css'
import '../styles/languages.css'

const { original, draft, state, pending, routeId, languageId, dirty, canSave, returnQuery, allowed, load, save } = useLanguageEditor(useRoute(), useRouter())
usePageLoading(() => state.loading)
const { leaveOpen, resolveLeave } = useDraftGuard(dirty, pending)
const form = ref(null)
const title = computed(() => languageId.value ? canSave.value ? 'ویرایش زبان' : 'جزئیات زبان' : 'زبان جدید')
const metadata = computed(() => languageMetadata(original.value))
async function submit() {
  if (!await save()) { await nextTick(); const invalid = form.value?.querySelector('[aria-invalid="true"]'); invalid?.focus(); invalid?.scrollIntoView({ block: 'center' }) }
}
</script>
<template>
  <div class="language-editor">
    <nav
      class="management-breadcrumb"
      aria-label="مسیر صفحه"
    >
      <RouterLink
        v-if="allowed('list')"
        :to="{ name: 'languages', query: returnQuery }"
      >
        <BaseIcon name="arrow-right-01" />زبان‌ها
      </RouterLink><span v-if="allowed('list')">/</span><span>{{ title }}</span>
    </nav>
    <LanguageEditorSkeleton
      v-if="state.loading"
      :breadcrumb="false"
    />
    <BaseErrorState
      v-else-if="state.error"
      :message="state.error"
      :retryable="![403, 404].includes(state.status)"
      @retry="load"
    />
    <div
      v-else-if="state.ready"
      class="language-editor-workspace"
    >
      <BaseCard class="language-form-card">
        <header class="language-form-heading">
          <span><BaseIcon name="global" /></span><div>
            <h2>
              {{ title }}<template v-if="original">
                · {{ original.name }}
              </template>
            </h2><p>نام زبان و نامک آن را برای آرشیو فیلم‌ها و سریال‌ها مشخص کنید.</p>
          </div>
        </header>
        <p
          v-if="!canSave"
          class="language-readonly-note"
        >
          <BaseIcon name="lock" />این اطلاعات برای شما فقط قابل مشاهده است.
        </p>
        <form
          ref="form"
          novalidate
          :aria-busy="pending"
          @submit.prevent="submit"
        >
          <p
            v-if="state.errors.form"
            class="field-error"
            role="alert"
          >
            {{ [state.errors.form].flat().join(' ') }}
          </p>
          <fieldset
            class="language-fields"
            :disabled="pending"
          >
            <BaseFormField
              v-slot="{ control }"
              label="نام زبان"
              :error="state.errors.name"
              hint="نامی که برای معرفی زبان محتوا نمایش داده می‌شود؛ مانند فارسی."
              required
            >
              <input
                v-bind="control"
                v-model="draft.name"
                :readonly="!canSave"
                maxlength="255"
                autocomplete="off"
                dir="auto"
                placeholder="مثلاً فارسی"
              />
            </BaseFormField>
            <BaseSlugField
              v-model="draft.slug"
              :title="draft.name"
              :max-length="255"
              :disabled="pending"
              :readonly="!canSave"
              :error="[state.errors.slug || ''].flat().join(' ')"
              hint="نامک باید یکتا باشد؛ مانند persian."
            />
          </fieldset>
          <div class="language-save-bar">
            <span
              class="language-draft-status"
              role="status"
            ><BaseIcon :name="dirty ? 'edit' : 'tick-circle'" />{{ pending ? 'در حال ذخیره زبان…' : dirty ? 'تغییرات ذخیره‌نشده دارید' : original ? 'اطلاعات ثبت‌شده زبان' : 'آماده ثبت زبان جدید' }}</span>
            <div>
              <RouterLink
                v-if="allowed('list')"
                :to="{ name: 'languages', query: returnQuery }"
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
                <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : original || routeId ? 'ذخیره تغییرات' : 'ثبت زبان' }}
              </BaseButton>
            </div>
          </div>
        </form>
      </BaseCard>
      <BaseCard class="language-record-card">
        <h3>{{ original ? 'اطلاعات ثبت زبان' : 'راهنمای ثبت زبان' }}</h3>
        <template v-if="original">
          <dl>
            <div>
              <dt>شناسه زبان</dt><dd>
                <bdi dir="ltr">#{{ languageId }}</bdi><BaseCopyButton
                  :value="String(languageId)"
                  label="شناسه زبان"
                />
              </dd>
            </div><div><dt>پست‌های متصل</dt><dd><span class="language-count">{{ languageNumber(original.post_count) }}<small>پست</small></span></dd></div><div><dt>تاریخ ایجاد</dt><dd><time :datetime="original.created_at || undefined">{{ formatApiDateTime(original.created_at) }}</time></dd></div><div><dt>آخرین ویرایش</dt><dd><time :datetime="original.updated_at || undefined">{{ formatApiDateTime(original.updated_at) }}</time></dd></div>
          </dl>
          <p>تعداد پست‌ها با اتصال زبان به فیلم‌ها و سریال‌ها تغییر می‌کند.</p>
        </template>
        <template v-else>
          <p>نام فارسی خوانا و نامک یکتا، پیدا کردن زبان را برای تیم ساده‌تر می‌کند.</p><div class="language-guide-example">
            <span>نام زبان<strong>فارسی</strong></span><span>نامک<bdi dir="ltr">persian</bdi></span>
          </div><p>پس از ثبت، این زبان در انتخاب زبان‌های پست در دسترس خواهد بود.</p>
        </template>
      </BaseCard>
      <BaseCard
        v-if="metadata.length"
        class="language-metadata"
      >
        <details>
          <summary>اطلاعات تکمیلی زبان <span>فقط مشاهده</span></summary><dl>
            <div
              v-for="entry in metadata"
              :key="entry.key"
            >
              <dt><bdi dir="auto">{{ entry.key }}</bdi></dt><dd><bdi dir="auto">{{ entry.value }}</bdi></dd>
            </div>
          </dl>
        </details>
      </BaseCard>
    </div>
    <BaseConfirmDialog
      :open="leaveOpen"
      title="خروج بدون ذخیره؟"
      description="تغییرات این زبان ذخیره نشده است. با خروج، پیش‌نویس کنار گذاشته می‌شود."
      confirm-label="خروج بدون ذخیره"
      cancel-label="ادامه ویرایش"
      @confirm="resolveLeave(true)"
      @cancel="resolveLeave(false)"
    />
  </div>
</template>
