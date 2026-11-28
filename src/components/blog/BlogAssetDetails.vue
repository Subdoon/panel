<script setup>
import { computed, onMounted, ref } from 'vue'
import BaseSelect from '../base/BaseSelect.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import BlogDialog from './BlogDialog.vue'
import BlogAssetImage from './BlogAssetImage.vue'
import { useBlogAccess } from '../../composables/useBlog.js'
import { getBlogAsset } from '../../services/blog.js'
import { formatApiDateTime } from '../../utils/dates.js'
import { toPersianDigits as num } from '../../utils/digits.js'
const props = defineProps({ assetId: { type: String, required: true } })
defineEmits(['close'])
const can = useBlogAccess(), asset = ref(null), loading = ref(true), error = ref(''), variant = ref('thumbnail')
const variants = computed(() => [
  ...(can('assets.show') ? [{ value: 'main', label: 'تصویر اصلی' }] : []),
  ...(can('assets.thumbnail') ? [{ value: 'thumbnail', label: 'بندانگشتی' }] : []),
  ...(can('assets.variant') ? (asset.value?.variants || []).filter(item => ['small', 'medium', 'large'].includes(item.name)).map(item => ({ value: item.name, label: `${({ small: 'کوچک', medium: 'متوسط', large: 'بزرگ' })[item.name]} · ${num(item.width)} × ${num(item.height)}` })) : []),
])
async function load() {
  loading.value = true; error.value = ''
  try { asset.value = await getBlogAsset(props.assetId); variant.value = variants.value[0]?.value || 'thumbnail' }
  catch (cause) { error.value = cause.message }
  finally { loading.value = false }
}
onMounted(load)
</script>
<template>
  <BlogDialog
    title="مشخصات تصویر بلاگ"
    wide
    @close="$emit('close')"
  >
    <BaseSkeleton
      v-if="loading"
      style="height: 350px"
    /><BaseErrorState
      v-else-if="error"
      :message="error"
      retryable
      @retry="load"
    /><template v-else-if="asset">
      <BaseSelect
        v-if="variants.length"
        v-model="variant"
        :options="variants"
        aria-label="اندازهٔ تصویر"
      /><BlogAssetImage
        v-if="variants.length"
        :asset-id="asset.id"
        :alt="asset.alt"
        :variant="variant"
        class="blog-detail-image"
      /><p
        v-else
        class="blog-notice"
      >
        برای نمایش فایل تصویر، مجوز دریافت آن لازم است.
      </p><strong>{{ asset.alt }}</strong><p
        v-if="asset.caption"
        class="blog-muted"
      >
        {{ asset.caption }}
      </p><dl class="blog-conflict-fields">
        <dt>شناسهٔ تصویر</dt><dd><bdi dir="ltr">{{ asset.id }}</bdi></dd><dt>نام فایل</dt><dd><bdi dir="auto">{{ asset.original_name || '—' }}</bdi></dd><dt>ابعاد اصلی</dt><dd>{{ num(asset.width) }} × {{ num(asset.height) }}</dd><dt>زمان بارگذاری</dt><dd>{{ formatApiDateTime(asset.created_at) }}</dd>
      </dl>
    </template>
  </BlogDialog>
</template>
