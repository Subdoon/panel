<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '../components/base/BaseButton.vue'
import BaseCard from '../components/base/BaseCard.vue'
import BaseCopyButton from '../components/base/BaseCopyButton.vue'
import BaseCreateFab from '../components/base/BaseCreateFab.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseErrorState from '../components/base/BaseErrorState.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseSelect from '../components/base/BaseSelect.vue'
import AdminPagination from '../components/admins/AdminPagination.vue'
import LibraryImage from '../components/images/LibraryImage.vue'
import ImageDetailsDialog from '../components/images/ImageDetailsDialog.vue'
import ImageUploadDialog from '../components/images/ImageUploadDialog.vue'
import ImagesLoading from '../components/images/ImagesLoading.vue'
import { useAdminRegion } from '../composables/useAdminRegion.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { canUseImages, imageSources, listImages } from '../services/images.js'
import { toPersianDigits as num } from '../utils/digits.js'
import { formatApiDateTime } from '../utils/dates.js'
import '../styles/posts.css'
import '../styles/management.css'
import '../styles/admins.css'

const route = useRoute(), router = useRouter()
const q = computed(() => typeof route.query.q === 'string' ? route.query.q.trim() : '')
const page = computed(() => Number(route.query.page ?? 1))
const perPage = computed(() => Number(route.query.per_page ?? 24))
const view = ref('grid'), sort = ref('recent'), selected = ref(null), uploading = ref(false)
const canList = computed(() => canUseImages('list'))
const validQuery = computed(() => Number.isSafeInteger(page.value) && page.value >= 1 && Number.isSafeInteger(perPage.value) && perPage.value >= 1 && perPage.value <= 100 && q.value.length <= 200)
const { state, load } = useAdminRegion(signal => listImages({ q: q.value, page: page.value, perPage: perPage.value }, signal), () => canList.value && validQuery.value)
usePageLoading(() => state.loading)
watch([q, page, perPage, canList], () => { selected.value = null; load() }, { immediate: true })
watch(() => canUseImages('upload'), allowed => { if (!allowed) uploading.value = false })

function change(values) {
  const query = { ...route.query, ...values }
  if (!query.q) delete query.q
  if (Number(query.page) === 1) delete query.page
  if (Number(query.per_page) === 24) delete query.per_page
  return router.push({ name: 'images', query })
}
function uploaded() {
  uploading.value = false
  if (!canList.value) return
  if (q.value || page.value !== 1 || !validQuery.value) change({ q: '', page: 1, per_page: 24 })
  else load()
}
async function refreshAfterMutation() {
  selected.value = null
  const result = await load()
  if (result && page.value > result.meta.last_page) await change({ page: result.meta.last_page })
}
const filename = image => image.original_name || image.title || image.alt
const images = computed(() => {
  const rows = state.data || []
  if (sort.value === 'name') return [...rows].sort((a, b) => filename(a).localeCompare(filename(b), 'fa', { numeric: true }))
  return sort.value === 'oldest' ? [...rows].reverse() : rows
})
function thumbnail(image) {
  const sources = imageSources(image)
  return sources.find(item => item.name === 'thumbnail') || sources.find(item => item.name === 'small') || sources[0]
}
const pageSizes = computed(() => [...new Set([12, 24, 48, 100, perPage.value])].sort((a, b) => a - b).map(value => ({ value, label: num(value) })))
</script>

<template>
  <div class="images-page">
    <BaseCard class="posts-library images-library">
      <header class="posts-library-heading">
        <div class="posts-library-title">
          <span class="posts-library-emblem"><BaseIcon name="gallery" /></span><div><h2>کتابخانه تصاویر</h2><p>تصاویر مقاله‌ها و دسته‌های بلاگ</p></div>
        </div>
        <BaseRefreshButton
          v-if="canList"
          :loading="state.loading"
          label="به‌روزرسانی تصاویر"
          @click="load"
        />
      </header>
      <BaseEmptyState
        v-if="!canList"
        icon="gallery"
        title="دسترسی بارگذاری تصویر"
        description="برای افزودن فایل به کتابخانه، دکمهٔ افزودن تصویر را بزنید."
      />
      <template v-else>
        <div class="posts-toolbar images-toolbar">
          <BaseListingSearch
            :model-value="q"
            label="جست‌وجوی تصاویر"
            placeholder="عنوان، نام فایل، متن جایگزین، توضیح یا شناسهٔ تصویر…"
            :maxlength="200"
            @search="change({ q: $event, page: 1 })"
          />
        </div>
        <div class="images-library-controls">
          <p
            class="images-results-count"
            aria-live="polite"
          >
            <template v-if="state.meta">
              <strong>{{ num(state.meta.total) }}</strong> {{ q ? 'تصویر مطابق جست‌وجو' : 'تصویر در کتابخانه' }}
            </template>
            <template v-else>
              {{ state.loading ? 'در حال دریافت تصاویر…' : 'فهرست تصاویر' }}
            </template>
          </p>
          <div class="images-sort-bar">
            <span>مرتب‌سازی همین صفحه</span>
            <BaseSelect
              v-model="sort"
              aria-label="مرتب‌سازی همین صفحه"
              :options="[{ value: 'recent', label: 'جدیدترین' }, { value: 'oldest', label: 'قدیمی‌ترین' }, { value: 'name', label: 'نام فایل' }]"
            />
          </div>
          <div
            class="posts-view-switch images-view-switch"
            role="group"
            aria-label="شیوه نمایش تصاویر"
          >
            <button
              type="button"
              aria-label="نمایش گالری تصاویر"
              :aria-pressed="view === 'grid'"
              @click="view = 'grid'"
            >
              <BaseIcon name="category" />
            </button>
            <button
              type="button"
              aria-label="نمایش فهرستی تصاویر"
              :aria-pressed="view === 'list'"
              @click="view = 'list'"
            >
              <BaseIcon name="task" />
            </button>
          </div>
        </div>
        <BaseEmptyState
          v-if="!validQuery"
          title="پارامترهای جست‌وجو معتبر نیستند"
          description="جست‌وجو را بازنشانی کنید تا صفحهٔ اول کتابخانه نمایش داده شود."
          icon="search-normal"
        >
          <BaseButton
            variant="secondary"
            @click="change({ q: '', page: 1, per_page: 24 })"
          >
            بازنشانی جست‌وجو
          </BaseButton>
        </BaseEmptyState>
        <ImagesLoading
          v-else-if="state.loading"
          :list="view === 'list'"
        />
        <BaseErrorState
          v-else-if="state.error"
          :message="state.error"
          :retryable="state.status !== 403"
          @retry="load"
        />
        <BaseEmptyState
          v-else-if="!images.length"
          icon="gallery"
          :title="q ? 'تصویری مطابق جست‌وجو پیدا نشد' : 'تصویری در این صفحه نیست'"
          :description="q ? 'نام فایل یا عبارت دیگری را امتحان کنید.' : 'تصاویر ثبت‌شدهٔ بلاگ در این کتابخانه نمایش داده می‌شوند.'"
        >
          <BaseButton
            v-if="q || page > 1"
            variant="secondary"
            @click="change({ q: '', page: 1 })"
          >
            بازگشت به کتابخانه
          </BaseButton>
        </BaseEmptyState>
        <div
          v-else-if="view === 'grid'"
          class="images-grid"
        >
          <article
            v-for="image in images"
            :key="image.id"
            class="image-card"
          >
            <button
              type="button"
              class="image-card-preview"
              :aria-label="`مشخصات ${filename(image)}`"
              @click="selected = image"
            >
              <LibraryImage
                :source="thumbnail(image)"
                :alt="image.alt"
              />
              <span class="image-preview-affordance"><BaseIcon name="eye" />مشخصات تصویر</span>
            </button>
            <div class="image-card-copy">
              <button
                type="button"
                class="image-filename"
                dir="auto"
                :title="image.title"
                @click="selected = image"
              >
                {{ image.title }}
              </button>
              <p class="image-owner">
                <bdi>{{ filename(image) }}</bdi>
              </p>
              <div class="image-card-facts">
                <bdi dir="ltr">{{ num(image.width) }} × {{ num(image.height) }}</bdi><span lang="en">WebP</span>
              </div>
            </div>
            <footer class="image-card-footer">
              <time :datetime="image.created_at">{{ formatApiDateTime(image.created_at) }}</time>
              <BaseCopyButton
                :value="image.id"
                label="شناسهٔ تصویر"
              />
            </footer>
          </article>
        </div>
        <div
          v-else
          class="table-scroll images-table-scroll"
          role="region"
          tabindex="0"
          aria-label="جدول تصاویر"
        >
          <table class="posts-table images-table">
            <thead>
              <tr>
                <th scope="col">
                  تصویر، عنوان و نام فایل
                </th><th scope="col">
                  متن جایگزین
                </th><th scope="col">
                  ابعاد
                </th><th scope="col">
                  تاریخ ثبت
                </th><th scope="col">
                  شناسه
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="image in images"
                :key="image.id"
              >
                <th scope="row">
                  <div class="image-row-identity">
                    <button
                      class="image-row-preview"
                      type="button"
                      :aria-label="`مشخصات ${filename(image)}`"
                      @click="selected = image"
                    >
                      <LibraryImage
                        :source="thumbnail(image)"
                        :alt="image.alt"
                      />
                    </button>
                    <div>
                      <button
                        class="image-filename"
                        type="button"
                        dir="auto"
                        @click="selected = image"
                      >
                        {{ image.title }}
                      </button>
                      <small dir="auto">{{ filename(image) }}</small>
                    </div>
                  </div>
                </th>
                <td><bdi>{{ image.alt }}</bdi></td><td><bdi dir="ltr">{{ num(image.width) }} × {{ num(image.height) }}</bdi></td><td>{{ formatApiDateTime(image.created_at) }}</td><td>
                  <BaseCopyButton
                    :value="image.id"
                    label="شناسهٔ تصویر"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div
          v-if="validQuery && state.meta"
          class="admins-list-footer"
        >
          <div class="admins-page-size">
            <label for="image-page-size">تعداد در صفحه</label><BaseSelect
              id="image-page-size"
              :model-value="perPage"
              :options="pageSizes"
              @update:model-value="change({ per_page: $event, page: 1 })"
            />
          </div>
          <AdminPagination
            :meta="state.meta"
            label="صفحه‌بندی تصاویر"
            @page="change({ page: $event })"
          />
        </div>
      </template>
    </BaseCard>
    <BaseCreateFab
      v-if="canUseImages('upload')"
      label="افزودن تصویر"
      @click="uploading = true"
    />
    <ImageUploadDialog
      v-if="uploading"
      @close="uploading = false"
      @uploaded="uploaded"
    />
    <ImageDetailsDialog
      v-if="selected && canList"
      :key="selected.id"
      :image="selected"
      @changed="refreshAfterMutation"
      @close="selected = null"
    />
  </div>
</template>
