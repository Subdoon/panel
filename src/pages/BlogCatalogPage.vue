<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute } from 'vue-router'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseSkeleton from '../components/base/BaseSkeleton.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import '../styles/blog.css'
import BlogPagination from '../components/blog/BlogPagination.vue'
import BlogCatalogEditor from '../components/blog/BlogCatalogEditor.vue'
import BlogDialog from '../components/blog/BlogDialog.vue'
import { useBlogAccess, useBlogList } from '../composables/useBlog.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { deleteBlog } from '../services/blog.js'
import { toast } from '../services/toast.js'
import { toPersianDigits as num } from '../utils/digits.js'
import { isBlogVersionConflict } from '../utils/blog.js'
const route = useRoute(), resource = computed(() => route.meta.blogResource), can = useBlogAccess(), editorOpen = ref(false), item = ref(null), readonly = ref(false), deletion = ref(null), pending = ref(false), editorBusy = ref(false), deleteConflict = ref(false), deleteErrors = ref({})
const label = computed(() => resource.value === 'categories' ? 'دسته‌بندی' : 'مجموعه')
const { rows, meta, loading, error, pageSize, load } = useBlogList(resource)
usePageLoading(loading)
function edit(row = null, view = false) { item.value = row; readonly.value = view; editorOpen.value = true }
function askDelete(row) { deletion.value = row; deleteConflict.value = false; deleteErrors.value = {} }
async function destroy() {
  if (pending.value || deleteConflict.value || !can(`${resource.value}.destroy`)) return
  pending.value = true
  try { await deleteBlog(resource.value, deletion.value.id, deletion.value.lock_version); toast.success(`${label.value} حذف شد.`); deletion.value = null; load() }
  catch (cause) { deleteConflict.value = isBlogVersionConflict(cause); deleteErrors.value = cause.errors || {}; toast.apiError(cause, 'حذف محتوا انجام نشد.') }
  finally { pending.value = false }
}
watch(resource, () => { editorOpen.value = false; deletion.value = null; load() })
onBeforeRouteLeave(() => !pending.value && !editorBusy.value); onBeforeRouteUpdate(() => !pending.value && !editorBusy.value)
onMounted(load)
</script>
<template>
  <div class="blog-page">
    <header class="blog-hero">
      <div><span class="blog-eyebrow"><BaseIcon :name="resource === 'categories' ? 'hierarchy-2-bulk' : 'book-open'" /> ساختار تحریریه</span><h1>{{ resource === 'categories' ? 'هر موضوع، جای خودش.' : 'یک مسیر پیوسته برای خواندن.' }}</h1><p>{{ resource === 'categories' ? 'موضوع‌ها را در یک ساختار روشن و حداکثر سه‌سطحی سازمان‌دهی کنید.' : 'مقاله‌های دنباله‌دار را در مجموعه‌های منظم کنار هم قرار دهید.' }}</p></div>
    </header>
    <section class="blog-panel">
      <div class="blog-heading">
        <h2>{{ label }}‌های بلاگ</h2><BaseRefreshButton
          :loading="loading"
          :disabled="pending || editorBusy"
          @click="load(meta.current_page)"
        />
      </div><div
        v-if="loading"
        class="blog-cards"
        role="status"
        aria-label="در حال دریافت ساختار بلاگ"
      >
        <BaseSkeleton
          v-for="n in 6"
          :key="n"
          style="height: 180px"
        />
      </div><BaseErrorState
        v-else-if="error"
        :message="error"
        retryable
        @retry="load()"
      /><BaseEmptyState
        v-else-if="!rows.length"
        icon="hierarchy-2-bulk"
        :title="`هنوز ${label}ی ثبت نشده است`"
        description="ساختار محتوا را متناسب با موضوع مقاله‌ها شکل دهید."
      />
      <div
        v-else
        class="blog-cards"
      >
        <article
          v-for="row in rows"
          :key="row.id"
          class="blog-panel blog-stack"
        >
          <div
            class="blog-heading"
            style="margin: 0"
          >
            <BaseIcon :name="resource === 'categories' ? 'hierarchy-2-bulk' : 'book-open'" /><span class="blog-muted">{{ row.is_active ? 'فعال' : 'غیرفعال' }} · شناسهٔ {{ num(row.id) }}</span>
          </div><h3 style="margin: 0; font-size: 15px">
            {{ row.title }}
          </h3><bdi
            class="blog-muted"
            dir="auto"
          >{{ row.slug }}</bdi><p class="blog-muted">
            {{ row.summary || row.description || 'توضیحی ثبت نشده است.' }}
          </p><span
            v-if="resource === 'categories'"
            class="blog-muted"
          >{{ row.parent_id ? `والد: ${rows.find(parent => parent.id === row.parent_id)?.title || num(row.parent_id)}` : 'دستهٔ ریشه' }} · ترتیب {{ num(row.sort_order) }}</span><div class="blog-actions">
            <BaseButton
              v-if="can(`${resource}.update`)"
              variant="secondary"
              @click="edit(row)"
            >
              ویرایش
            </BaseButton><BaseButton
              v-else-if="can(`${resource}.show`)"
              variant="secondary"
              @click="edit(row, true)"
            >
              مشاهده
            </BaseButton><button
              v-if="can(`${resource}.destroy`)"
              type="button"
              class="blog-text-button"
              @click="askDelete(row)"
            >
              حذف
            </button>
          </div>
        </article>
      </div>
      <BlogPagination
        :meta="meta"
        :loading="loading"
        :page-size="pageSize"
        @page="load"
        @size="pageSize = $event; load()"
      />
    </section><BaseCreateFab
      v-if="can(`${resource}.store`)"
      :label="`ایجاد ${label}`"
      :disabled="pending || editorBusy"
      @click="edit()"
    />
    <BlogCatalogEditor
      v-if="editorOpen"
      :resource="resource"
      :item="item"
      :readonly="readonly"
      :options="rows"
      @close="editorOpen = false"
      @saved="editorOpen = false; load(meta.current_page)"
      @busy="editorBusy = $event"
    />
    <BlogDialog
      v-if="deletion"
      :title="`حذف ${label}`"
      :pending="pending"
      @close="deletion = null"
    >
      <strong>{{ deletion.title }}</strong><p class="blog-notice blog-notice--warning">
        حذف فقط در صورت نبود وابستگی مجاز است؛ ارجاع مقاله‌ها و نسخه‌های تاریخی نیز بررسی می‌شوند.
      </p><p
        v-if="deleteConflict"
        class="blog-notice"
        role="alert"
      >
        نسخه یا وابستگی‌ها تغییر کرده‌اند. پنجره را ببندید و فهرست را تازه‌سازی کنید؛ سپس دوباره تصمیم بگیرید.
      </p><p
        v-for="(messages, key) in deleteErrors"
        :key="key"
        class="blog-field-error"
        role="alert"
      >
        {{ messages.join(' ') }}
      </p><BaseButton
        :disabled="pending || deleteConflict"
        @click="destroy"
      >
        {{ pending ? 'در حال حذف…' : `تأیید حذف ${label}` }}
      </BaseButton>
    </BlogDialog>
  </div>
</template>
