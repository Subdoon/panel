<script setup>
import { computed, onMounted, ref } from 'vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseIdSelect from '../components/base/BaseIdSelect.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseSkeleton from '../components/base/BaseSkeleton.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import '../styles/blog.css'
import BlogBadge from '../components/blog/BlogBadge.vue'
import BlogPagination from '../components/blog/BlogPagination.vue'
import BlogAssetImage from '../components/blog/BlogAssetImage.vue'
import { useBlogAccess, useBlogList } from '../composables/useBlog.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { listBlog } from '../services/blog.js'
import { postStatuses } from '../utils/blog.js'
import { formatApiDateTime } from '../utils/dates.js'
import { normalizeDigits, toPersianDigits as num } from '../utils/digits.js'
const can = useBlogAccess(), search = ref(''), filterError = ref(''), categories = ref([]), series = ref([]), lookupError = ref('')
const advanced = ref(false)
const { rows, meta, filters, pageSize, loading, error, load } = useBlogList('posts', { q: '', status: '', category_id: '', series_id: '', tag: '' })
usePageLoading(loading)
const filtered = computed(() => Object.values(filters).some(Boolean))
async function lookups() {
  lookupError.value = ''
  const result = await Promise.allSettled([can('categories.index') ? listBlog('categories', { perPage: 100 }) : null, can('series.index') ? listBlog('series', { perPage: 100 }) : null])
  if (result[0].status === 'fulfilled') categories.value = result[0].value?.data || []
  if (result[1].status === 'fulfilled') series.value = result[1].value?.data || []
  if (result.some(item => item.status === 'rejected')) lookupError.value = 'بخشی از گزینه‌ها دریافت نشد؛ می‌توانید شناسه را دستی وارد کنید.'
}
function apply() {
  for (const key of ['category_id', 'series_id']) {
    const value = normalizeDigits(String(filters[key])).trim()
    if (value && (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)))) { filterError.value = 'شناسهٔ دسته و مجموعه باید عدد صحیح مثبت باشد.'; return }
    filters[key] = value
  }
  filterError.value = ''; filters.q = search.value.trim(); load()
}
function reset() { search.value = ''; Object.assign(filters, { q: '', status: '', category_id: '', series_id: '', tag: '' }); filterError.value = ''; load() }
onMounted(() => { load(); lookups() })
</script>
<template>
  <div class="blog-page">
    <header class="blog-hero">
      <div><span class="blog-eyebrow"><BaseIcon name="document-text" /> میز تحریریه</span><h1>ایده‌های خوب، خواندنی می‌شوند.</h1><p>از اولین پیش‌نویس تا لحظهٔ انتشار؛ مقاله‌های ساب‌دون را اینجا بنویسید و مدیریت کنید.</p></div><div
        class="blog-hero-art"
        aria-hidden="true"
      >
        <div class="blog-paper">
          <BaseIcon name="document-text" />
        </div><span class="blog-art-stamp"><BaseIcon name="document-text" /></span>
      </div>
    </header>
    <section
      class="blog-panel"
      aria-label="فهرست مقاله‌های بلاگ"
    >
      <div class="blog-toolbar">
        <div
          class="blog-tabs"
          aria-label="فیلتر وضعیت مقاله"
        >
          <button
            type="button"
            :aria-pressed="!filters.status"
            @click="filters.status = ''; load()"
          >
            همهٔ مقاله‌ها
          </button><button
            v-for="status in postStatuses"
            :key="status.value"
            type="button"
            :aria-pressed="filters.status === status.value"
            @click="filters.status = status.value; load()"
          >
            {{ status.label }}
          </button>
        </div><BaseRefreshButton
          :loading="loading"
          @click="load(meta.current_page)"
        />
      </div>
      <form
        class="blog-filters"
        @submit.prevent="apply"
      >
        <label class="blog-field"><span>جست‌وجوی مقاله</span><input
          v-model="search"
          maxlength="200"
          placeholder="عنوان یا متن پیش‌نویس…"
        /></label>
        <button
          type="button"
          class="blog-filter-toggle blog-text-button"
          :aria-expanded="advanced"
          aria-controls="blog-advanced-filters"
          @click="advanced = !advanced"
        >
          {{ advanced ? 'بستن فیلترهای بیشتر' : 'دسته، مجموعه و برچسب' }}
        </button>
        <div
          id="blog-advanced-filters"
          class="blog-advanced-fields"
          :class="{ 'is-expanded': advanced }"
        >
          <div class="blog-field">
            <span>دسته‌بندی</span><BaseIdSelect
              v-model="filters.category_id"
              aria-label="دسته‌بندی مقاله"
              searchable
              search-label="جست‌وجوی دسته‌بندی مقاله"
              :options="[{ value: '', label: 'همهٔ دسته‌ها' }, ...categories.map(item => ({ value: item.id, label: item.title }))]"
            />
          </div>
          <div class="blog-field">
            <span>مجموعه</span><BaseIdSelect
              v-model="filters.series_id"
              aria-label="مجموعهٔ مقاله"
              searchable
              search-label="جست‌وجوی مجموعهٔ مقاله"
              :options="[{ value: '', label: 'همهٔ مجموعه‌ها' }, ...series.map(item => ({ value: item.id, label: item.title }))]"
            />
          </div>
          <label class="blog-field"><span>برچسب</span><input
            v-model="filters.tag"
            maxlength="60"
            placeholder="نام دقیق برچسب"
          /></label>
        </div><BaseButton
          type="submit"
          variant="secondary"
          :disabled="loading"
        >
          اعمال فیلتر
        </BaseButton>
      </form>
      <p
        v-if="filterError"
        class="blog-field-error"
        role="alert"
      >
        {{ filterError }}
      </p><p
        v-if="lookupError"
        class="blog-muted"
      >
        {{ lookupError }} <button
          type="button"
          class="blog-text-button"
          @click="lookups"
        >
          تلاش دوباره
        </button>
      </p>
      <div class="blog-heading">
        <h2>{{ filters.status ? postStatuses.find(item => item.value === filters.status)?.label : 'کتابخانهٔ مقاله‌ها' }}</h2><button
          v-if="filtered"
          type="button"
          class="blog-text-button"
          @click="reset"
        >
          پاک‌کردن فیلترها
        </button><small v-else-if="!loading && !error">{{ num(meta.total) }} مقاله</small>
      </div>
      <div
        v-if="loading"
        class="blog-cards"
        role="status"
        aria-label="در حال دریافت مقاله‌ها"
      >
        <BaseSkeleton
          v-for="n in 6"
          :key="n"
          class="blog-skeleton"
        />
      </div>
      <BaseErrorState
        v-else-if="error"
        :message="error"
        retryable
        @retry="load()"
      />
      <BaseEmptyState
        v-else-if="!rows.length"
        icon="document-text"
        :title="filtered ? 'مقاله‌ای با این شرایط پیدا نشد' : 'جای اولین مقالهٔ شما اینجاست'"
        :description="filtered ? 'عبارت جست‌وجو یا فیلترها را تغییر دهید.' : 'مقالهٔ تازه را به‌صورت پیش‌نویس بسازید و هر زمان آماده بود منتشر کنید.'"
      />
      <div
        v-else
        class="blog-cards"
      >
        <article
          v-for="post in rows"
          :key="post.id"
          class="blog-post-card"
        >
          <div class="blog-card-cover">
            <BlogAssetImage
              :asset-id="post.thumbnail?.id || ''"
              :alt="post.thumbnail?.alt || post.title"
            /><BlogBadge :status="post.status" />
          </div><div class="blog-card-copy">
            <div class="blog-row-meta">
              <span>{{ post.categories?.[0]?.title || 'بدون دسته‌بندی' }}</span><span><BaseIcon name="timer" />{{ num(post.reading_minutes) }} دقیقه</span>
            </div><h3>
              <RouterLink
                v-if="can('posts.show')"
                :to="`/blog/posts/${post.id}`"
              >
                {{ post.title }}
              </RouterLink><span v-else>{{ post.title }}</span>
            </h3><p>{{ post.summary || 'هنوز خلاصه‌ای برای این مقاله نوشته نشده است.' }}</p><div class="blog-card-bottom">
              <span>{{ post.author_name || 'نویسنده تعیین نشده' }}</span><RouterLink
                v-if="can('posts.show')"
                :to="`/blog/posts/${post.id}`"
                class="blog-link"
              >
                {{ can('posts.update') ? 'ادامهٔ ویرایش' : 'مشاهدهٔ مقاله' }}<BaseIcon name="arrow-left-01" />
              </RouterLink>
            </div><small class="blog-muted">{{ post.status === 'scheduled' ? 'انتشار در ' + formatApiDateTime(post.scheduled_at) : 'آخرین تغییر: ' + formatApiDateTime(post.updated_at) }}</small><small
              v-if="post.schedule_failure"
              class="blog-field-error"
            >انتشار زمان‌بندی‌شده انجام نشده؛ مقاله را بررسی کنید.</small>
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
    </section>
    <BaseCreateFab
      v-if="can('posts.store')"
      label="نوشتن مقالهٔ تازه"
      to="/blog/posts/create"
    />
  </div>
</template>
