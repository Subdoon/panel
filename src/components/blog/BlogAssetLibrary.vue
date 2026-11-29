<script setup>
import { onMounted, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import BaseRefreshButton from '../base/BaseRefreshButton.vue'
import BlogAssetImage from './BlogAssetImage.vue'
import BlogPagination from './BlogPagination.vue'
import BlogAssetDetails from './BlogAssetDetails.vue'
import { useBlogAccess, useBlogList } from '../../composables/useBlog.js'
import { usePageLoading } from '../../composables/usePageLoading.js'
import { toPersianDigits as num } from '../../utils/digits.js'
const props = defineProps({ selectable: Boolean })
defineEmits(['select'])
const can = useBlogAccess(), query = ref('')
const detail = ref(null)
const { rows, meta, filters, loading, error, pageSize, load } = useBlogList('assets', { q: '' })
usePageLoading(() => !props.selectable && loading.value)
function search() { filters.q = query.value.trim(); load() }
onMounted(() => { if (can('assets.index')) load() })
defineExpose({ reload: load })
</script>
<template>
  <div class="blog-stack">
    <form
      v-if="can('assets.index')"
      class="blog-actions"
      @submit.prevent="search"
    >
      <label
        class="blog-field"
        style="flex: 1"
      ><span>جست‌وجوی تصاویر</span><input
        v-model="query"
        maxlength="200"
        placeholder="نام فایل، متن جایگزین یا شناسهٔ تصویر…"
      /></label><BaseButton
        type="submit"
        variant="secondary"
        :disabled="loading"
      >
        جست‌وجو
      </BaseButton><BaseRefreshButton
        :loading="loading"
        @click="load(meta.current_page)"
      />
    </form>
    <p
      v-if="!can('assets.index')"
      class="blog-notice"
    >
      برای انتخاب تصویر از گالری، مجوز فهرست تصاویر لازم است.
    </p>
    <div
      v-else-if="loading"
      class="blog-library-grid"
      role="status"
      aria-label="در حال دریافت تصاویر"
    >
      <BaseSkeleton
        v-for="n in 8"
        :key="n"
        style="height: 180px; border-radius: 14px"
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
      icon="gallery"
      title="تصویری پیدا نشد"
      description="تصاویر بارگذاری‌شدهٔ بلاگ در این گالری نگهداری می‌شوند."
    />
    <div
      v-else
      class="blog-library-grid"
    >
      <component
        :is="selectable || can('assets.metadata') ? 'button' : 'article'"
        v-for="asset in rows"
        :key="asset.id"
        :type="selectable || can('assets.metadata') ? 'button' : undefined"
        class="blog-asset-card"
        :aria-label="selectable ? `انتخاب ${asset.alt}` : can('assets.metadata') ? `مشخصات ${asset.alt}` : undefined"
        @click="selectable ? $emit('select', asset) : can('assets.metadata') && (detail = asset.id)"
      >
        <BlogAssetImage
          :asset-id="asset.id"
          :alt="asset.alt"
          :title="asset.title || asset.caption || asset.alt"
        /><span class="blog-asset-card-copy"><strong>{{ asset.title || asset.caption || asset.alt }}</strong><small>{{ num(asset.width) }} × {{ num(asset.height) }} · WebP</small><code>{{ asset.id }}</code><small v-if="asset.caption">{{ asset.caption }}</small></span>
      </component>
    </div>
    <BlogPagination
      v-if="can('assets.index')"
      :meta="meta"
      :loading="loading"
      :page-size="pageSize"
      @page="load"
      @size="pageSize = $event; load()"
    />
    <BlogAssetDetails
      v-if="detail"
      :asset-id="detail"
      @close="detail = null"
    />
  </div>
</template>
