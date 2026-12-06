<script setup>
import { computed, ref, watch } from 'vue'
import AdminPagination from '../admins/AdminPagination.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseListingSearch from '../base/BaseListingSearch.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import PostVisual from '../posts/PostVisual.vue'
import { useAdminRegion } from '../../composables/useAdminRegion.js'
import { canUseCatalogImages, catalogImageKinds, catalogImagePreview, listCatalogImages } from '../../services/catalogImages.js'

const props = defineProps({ kind: { type: String, default: '' }, picker: Boolean, disabled: Boolean })
const emit = defineEmits(['select', 'delete'])
const tabs = [{ value: '', label: 'همه تصاویر' }, ...catalogImageKinds]
const filter = ref('')
const query = ref('')
const page = ref(1)
const kind = computed(() => props.kind || filter.value)
const canList = computed(() => canUseCatalogImages('list'))
const { state, load } = useAdminRegion(signal => listCatalogImages({ kind: kind.value, q: query.value, page: page.value }, signal), () => canList.value)
watch([kind, query, page, canList], load, { immediate: true })

function setQuery(value) {
  page.value = 1
  query.value = value
}
function setKind(value) {
  page.value = 1
  filter.value = value
}
function refresh(afterDelete = false) {
  if (afterDelete && state.data?.length === 1 && page.value > 1) page.value -= 1
  else load()
}
defineExpose({ refresh })
</script>

<template>
  <div
    v-if="canList"
    class="catalog-image-browser"
    :aria-busy="state.loading"
  >
    <div
      v-if="!picker"
      class="posts-type-tabs"
      role="group"
      aria-label="نوع تصویر"
    >
      <button
        v-for="tab in tabs"
        :key="tab.value"
        type="button"
        :class="{ 'is-active': filter === tab.value }"
        :aria-pressed="filter === tab.value"
        :disabled="disabled"
        @click="setKind(tab.value)"
      >
        {{ tab.label }}
      </button>
    </div>
    <BaseListingSearch
      :model-value="query"
      label="جست‌وجو بر اساس نام تصویر، نام پست یا شناسه IMDb"
      placeholder="نام تصویر، نام پست یا شناسه IMDb"
      :maxlength="200"
      :disabled="disabled"
      @search="setQuery"
    />
    <div
      v-if="state.loading"
      class="catalog-image-grid"
      role="status"
      aria-label="در حال دریافت تصاویر"
    >
      <BaseSkeleton
        v-for="index in 6"
        :key="index"
        style="height: 150px"
      />
    </div>
    <BaseErrorState
      v-else-if="state.error"
      :message="state.error"
      :retryable="state.status !== 403"
      @retry="load"
    />
    <BaseEmptyState
      v-else-if="!state.data?.length"
      title="تصویری پیدا نشد"
      :description="query ? 'عبارت دیگری را جست‌وجو کنید.' : 'هنوز تصویری در این بخش وجود ندارد.'"
    />
    <div
      v-else
      class="catalog-image-grid"
    >
      <article
        v-for="image in state.data"
        :key="image.id"
        class="catalog-image-card"
      >
        <component
          :is="picker ? 'button' : 'div'"
          :type="picker ? 'button' : undefined"
          :disabled="picker ? disabled : undefined"
          :aria-label="picker ? 'انتخاب ' + image.name : undefined"
          class="catalog-image-preview"
          :class="{ 'is-poster': image.kind === 'thumbnail' }"
          @click="picker && emit('select', image)"
        >
          <PostVisual
            :collection="image.kind === 'cover' ? 'post_cover' : 'post_thumbnail'"
            :post="{ meta: { cover_path: catalogImagePreview(image), thumbnail_path: catalogImagePreview(image) } }"
          />
          <bdi :title="image.name">{{ image.name }}</bdi>
        </component>
        <div
          v-if="!picker"
          class="catalog-image-tools"
        >
          <small>{{ image.kind === 'cover' ? 'کاور' : 'پوستر' }}<template v-if="image.in_use"> · متصل به پست</template></small>
          <BaseButton
            v-if="canUseCatalogImages('delete')"
            variant="secondary"
            :disabled="disabled || image.in_use"
            :aria-label="'حذف ' + image.name"
            @click="emit('delete', image)"
          >
            <BaseIcon name="trash" />
          </BaseButton>
        </div>
      </article>
    </div>
    <AdminPagination
      v-if="state.meta && state.meta.last_page > 1"
      :meta="state.meta"
      :disabled="disabled"
      label="صفحه‌بندی تصاویر"
      @page="page = $event"
    />
  </div>
</template>

<style scoped>
.catalog-image-browser { display: grid; gap: 16px; }
.catalog-image-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(150px, 100%), 1fr)); gap: 12px; }
.catalog-image-card { min-width: 0; overflow: hidden; border: 1px solid var(--border); border-radius: 12px; background: var(--surface-muted); }
.catalog-image-preview { display: grid; width: 100%; gap: 7px; padding: 8px; text-align: start; color: var(--text); font: inherit; }
button.catalog-image-preview { border: 0; background: transparent; cursor: pointer; }
button.catalog-image-preview:hover { background: var(--surface-soft); }
button.catalog-image-preview:focus-visible { outline-offset: -2px; }
.catalog-image-preview :deep(.post-visual) { width: 100%; height: 128px; }
.catalog-image-preview.is-poster :deep(img) { object-fit: contain; }
.catalog-image-preview bdi { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.catalog-image-tools { display: flex; align-items: center; justify-content: space-between; gap: 5px; padding: 0 8px 8px; color: var(--text-secondary); }
.catalog-image-tools :deep(.base-button) { min-width: 36px; min-height: 36px; padding: 0 8px; }
@media (max-width: 400px) {
  .catalog-image-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
}
</style>
