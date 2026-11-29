<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseSkeleton from '../components/base/BaseSkeleton.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import BlogPageSkeleton from '../components/blog/BlogPageSkeleton.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import '../styles/blog.css'
import BlogBadge from '../components/blog/BlogBadge.vue'
import BlogPostFields from '../components/blog/BlogPostFields.vue'
import BlogPostActionDialog from '../components/blog/BlogPostActionDialog.vue'
import BlogRevisions from '../components/blog/BlogRevisions.vue'
import BlogConflict from '../components/blog/BlogConflict.vue'
import BlogDialog from '../components/blog/BlogDialog.vue'
import BlogRichContent from '../components/blog/BlogRichContent.vue'
import { useBlogAccess, useBlogEditor } from '../composables/useBlog.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { previewBlogPost } from '../services/blog.js'
import { hasAdminSession } from '../services/adminSession.js'
import { formatApiDateTime } from '../utils/dates.js'
const route = useRoute(), router = useRouter(), can = useBlogAccess(), id = computed(() => route.params.id ? Number(route.params.id) : null)
const state = useBlogEditor('posts', id)
const { record, draft, dirty, editable, loading, error, pending, errors, conflict, latest, conflictLoading, conflictError, load, save, accept, inspectConflict, resolveConflict } = state
usePageLoading(loading)
const uploading = ref(false), actionBusy = ref(false), action = ref(''), revision = ref(null), showRevisions = ref(false), preview = ref(null), previewLoading = ref(false), previewError = ref(''), leaving = ref(null), leaveDialog = ref(false), approvedLeave = ref(false), previewOpen = ref(false)
const busy = computed(() => pending.value || uploading.value || actionBusy.value)
const previewMode = ref('draft')
const mobileOptions = ref(false)
const previewDocument = computed(() => preview.value?.[previewMode.value] || preview.value)
const ready = computed(() => [{ label: 'عنوان مقاله', done: !!draft.title.trim() }, { label: 'متن مقاله', done: !!draft.body_html.replace(/<[^>]*>/g, '').trim() }, { label: 'نام نویسنده', done: !!draft.author_name?.trim() }, { label: 'دستهٔ اصلی', done: !!draft.primary_category_id }, { label: 'تصویر اصلی و بندانگشتی', done: !!draft.featured_asset_id }])
async function submit() {
  if (busy.value) return
  const result = await save()
  if (result && !id.value && can('posts.show')) { approvedLeave.value = true; await router.replace(`/blog/posts/${result.id}`); approvedLeave.value = false }
}
async function openPreview() {
  previewOpen.value = true; preview.value = null; previewLoading.value = true; previewError.value = ''; previewMode.value = 'draft'
  try { preview.value = await previewBlogPost(record.value.id) }
  catch (cause) { previewError.value = cause.message }
  finally { previewLoading.value = false }
}
function requestLeave(to) {
  if (!hasAdminSession() || to.name === 'access-denied') return true
  if (busy.value) return false
  if (!dirty.value || approvedLeave.value) return true
  leaving.value = to.fullPath; leaveDialog.value = true; return false
}
async function leave() { approvedLeave.value = true; leaveDialog.value = false; await router.push(leaving.value); approvedLeave.value = false }
function unload(event) { if (busy.value || dirty.value) { event.preventDefault(); event.returnValue = '' } }
onMounted(() => window.addEventListener('beforeunload', unload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', unload))
onBeforeRouteLeave(requestLeave); onBeforeRouteUpdate(requestLeave)
function changed(post) { accept(post); action.value = ''; showRevisions.value = false }
</script>
<template>
  <div class="blog-page">
    <div class="blog-heading">
      <RouterLink
        v-if="can('posts.index')"
        to="/blog"
        class="blog-link"
      >
        <BaseIcon name="arrow-right-01" />بازگشت به مقاله‌ها
      </RouterLink><span class="blog-muted">{{ id ? 'فضای کار مقاله' : 'مقالهٔ تازه' }}</span>
    </div>
    <BlogPageSkeleton
      v-if="loading"
      layout="blog-editor"
    /><BaseErrorState
      v-else-if="error"
      :message="error"
      retryable
      @retry="load"
    />
    <template v-else>
      <BlogConflict
        v-if="conflict"
        :latest="latest"
        :loading="conflictLoading"
        :error="conflictError"
        :can-read="can('posts.show')"
        @inspect="inspectConflict"
        @resolve="resolveConflict"
      /><div
        v-if="Object.keys(errors).length"
        class="blog-notice"
        role="alert"
      >
        <strong>موارد زیر را بررسی کنید:</strong><p
          v-for="(messages, key) in errors"
          :key="key"
          class="blog-field-error"
        >
          {{ messages.join(' ') }}
        </p>
      </div>
      <div class="blog-mobile-toolbar blog-panel">
        <div
          class="blog-heading"
          style="margin: 0"
        >
          <BlogBadge :status="record?.status || 'draft'" /><span class="blog-muted">{{ dirty ? 'ذخیره نشده' : 'ذخیره‌شده' }}</span>
        </div><div class="blog-actions">
          <BaseButton
            v-if="editable"
            :disabled="busy || conflict"
            @click="submit"
          >
            {{ pending ? 'در حال ذخیره…' : 'ذخیرهٔ پیش‌نویس' }}
          </BaseButton><BaseButton
            variant="secondary"
            :aria-expanded="mobileOptions"
            aria-controls="blog-editor-management"
            @click="mobileOptions = !mobileOptions"
          >
            {{ mobileOptions ? 'بستن ابزارها' : 'نشر و مدیریت' }}
          </BaseButton>
        </div>
      </div>
      <div class="blog-editor-layout">
        <div class="blog-stack">
          <BlogPostFields
            :key="`${record?.id || 'new'}-${record?.lock_version || 0}`"
            :draft="draft"
            :post-id="record?.id || id"
            :disabled="!editable || busy || conflict"
            :errors="errors"
            @change="(key, value) => draft[key] = value"
            @busy="uploading = $event"
          /><BlogRevisions
            v-if="record && showRevisions && can('posts.revisions')"
            :key="record.lock_version"
            :post-id="record.id"
            :disabled="dirty || busy"
            @restore="revision = $event; action = 'restore'"
          />
        </div>
        <aside
          id="blog-editor-management"
          class="blog-editor-sidebar"
          :class="{ 'is-expanded': mobileOptions }"
        >
          <section class="blog-panel blog-stack">
            <div
              class="blog-heading"
              style="margin: 0"
            >
              <h2>وضعیت مقاله</h2><BlogBadge :status="record?.status || 'draft'" />
            </div><span
              class="blog-muted"
              role="status"
            >{{ dirty ? 'تغییرات ذخیره‌نشده دارید' : record ? 'نسخهٔ ذخیره‌شده' : 'نوشتن را شروع کنید' }}</span><BaseButton
              v-if="editable"
              class="blog-desktop-save"
              :disabled="busy || conflict"
              @click="submit"
            >
              {{ pending ? 'در حال ذخیره…' : 'ذخیرهٔ پیش‌نویس' }}
            </BaseButton><p class="blog-muted">
              ذخیرهٔ پیش‌نویس، نسخهٔ عمومی یا زمان‌بندی‌شده را تغییر نمی‌دهد.
            </p>
            <template v-if="record">
              <BaseButton
                v-if="can('posts.publish')"
                :disabled="dirty || busy || conflict"
                @click="action = 'publish'"
              >
                انتشار یا زمان‌بندی
              </BaseButton><BaseButton
                v-if="can('posts.preview')"
                variant="secondary"
                :disabled="busy"
                @click="openPreview"
              >
                پیش‌نمایش نسخهٔ ذخیره‌شده
              </BaseButton><BaseButton
                v-if="can('posts.settings')"
                variant="secondary"
                :disabled="dirty || busy || conflict"
                @click="action = 'settings'"
              >
                دیدگاه‌ها و موعد بازبینی
              </BaseButton><BaseButton
                v-if="can('posts.revisions')"
                variant="secondary"
                :disabled="busy"
                @click="showRevisions = !showRevisions"
              >
                {{ showRevisions ? 'بستن تاریخچهٔ نسخه‌ها' : 'تاریخچه و بازیابی نسخه' }}
              </BaseButton><BaseButton
                v-if="can('posts.archive') && record.status !== 'archived'"
                variant="secondary"
                :disabled="dirty || busy || conflict"
                @click="action = 'archive'"
              >
                بایگانی مقاله
              </BaseButton><p
                v-if="dirty"
                class="blog-muted"
              >
                پیش از عملیات انتشار، تنظیمات یا بازیابی، تغییرات را ذخیره کنید.
              </p>
            </template>
          </section><section class="blog-panel">
            <h2>پیش از انتشار</h2><ul class="blog-checklist">
              <li
                v-for="check in ready"
                :key="check.label"
                :data-complete="check.done"
              >
                <BaseIcon :name="check.done ? 'tick-circle' : 'info-circle'" />{{ check.label }}
              </li>
            </ul><p
              class="blog-muted"
              style="margin-top: 16px"
            >
              فعال‌بودن دسته، والدهای آن و مجموعه در سرور بررسی می‌شود.
            </p>
          </section><section
            v-if="record"
            class="blog-panel blog-stack"
          >
            <span class="blog-muted">آخرین تغییر: {{ formatApiDateTime(record.updated_at) }}</span><span
              v-if="record.scheduled_at"
              class="blog-muted"
            >زمان انتشار: {{ formatApiDateTime(record.scheduled_at) }}</span><span
              v-if="record.review_due_at"
              class="blog-muted"
            >موعد بازبینی: {{ formatApiDateTime(record.review_due_at) }}</span><p
              v-if="record.schedule_failure"
              class="blog-notice blog-notice--warning"
            >
              انتشار زمان‌بندی‌شده ناموفق بوده است. شرایط مقاله را بررسی و دوباره اقدام کنید.
            </p><p
              v-if="record.unavailable_related_ids?.length"
              class="blog-notice"
            >
              برخی مقاله‌های مرتبط فعلاً قابل نمایش عمومی نیستند.
            </p>
          </section>
        </aside>
      </div>
    </template>
    <BlogPostActionDialog
      v-if="action && record"
      :post="record"
      :action="action"
      :revision="revision"
      @close="action = ''"
      @changed="changed"
      @busy="actionBusy = $event"
    />
    <BlogDialog
      v-if="previewOpen"
      title="پیش‌نمایش مقالهٔ ذخیره‌شده"
      wide
      @close="previewOpen = false"
    >
      <BaseSkeleton
        v-if="previewLoading"
        style="height: 250px"
      /><BaseErrorState
        v-else-if="previewError"
        :message="previewError"
        retryable
        @retry="openPreview"
      /><article
        v-else-if="preview"
        class="blog-stack"
      >
        <p class="blog-muted">
          این پیش‌نمایش خصوصی است و آخرین نسخهٔ ذخیره‌شده را نشان می‌دهد.
        </p><BaseSelect
          v-model="previewMode"
          aria-label="نسخهٔ پیش‌نمایش"
          :options="[{ value: 'draft', label: 'پیش‌نویس ذخیره‌شده' }, ...(preview.published ? [{ value: 'published', label: 'نسخهٔ منتشرشده' }] : []), ...(preview.scheduled_document ? [{ value: 'scheduled_document', label: 'نسخهٔ ثابت زمان‌بندی‌شده' }] : [])]"
        /><h2>{{ previewDocument.title }}</h2><p>{{ previewDocument.summary }}</p><BlogRichContent :html="previewDocument.body_html" />
      </article>
    </BlogDialog>
    <BlogDialog
      v-if="leaveDialog"
      title="تغییرات ذخیره نشده‌اند"
      @close="leaveDialog = false"
    >
      <p class="blog-notice">
        با خروج از این صفحه، تغییرات ذخیره‌نشده از دست می‌روند.
      </p><BaseButton
        variant="secondary"
        @click="leaveDialog = false"
      >
        ادامهٔ نوشتن
      </BaseButton><BaseButton @click="leave">
        خروج بدون ذخیره
      </BaseButton>
    </BlogDialog>
  </div>
</template>
