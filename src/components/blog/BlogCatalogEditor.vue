<script setup>
import { computed, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIdSelect from '../base/BaseIdSelect.vue'
import BaseRichTextEditor from '../base/BaseRichTextEditor.vue'
import BaseSlugField from '../base/BaseSlugField.vue'
import BlogDialog from './BlogDialog.vue'
import BlogConflict from './BlogConflict.vue'
import BlogImageField from './BlogImageField.vue'
import BlogImagePicker from './BlogImagePicker.vue'
import { useBlogAccess, useBlogEditor } from '../../composables/useBlog.js'
import { BlogImageExtension } from '../../utils/blogImageExtension.js'
import { imageRecommendations } from '../../config/imageRecommendations.js'
const props = defineProps({ resource: { type: String, required: true }, item: { type: Object, default: null }, options: { type: Array, default: () => [] }, readonly: Boolean })
const emit = defineEmits(['close', 'saved', 'busy'])
const can = useBlogAccess(), uploading = ref(false), picker = ref(false), editor = ref(null), dialog = ref(null)
const { draft, pending, errors, conflict, latest, conflictLoading, conflictError, save, inspectConflict, resolveConflict } = useBlogEditor(() => props.resource, () => props.item?.id, () => props.item)
const title = computed(() => `${props.readonly ? 'مشاهدهٔ' : props.item ? 'ویرایش' : 'ایجاد'} ${props.resource === 'categories' ? 'دسته‌بندی' : 'مجموعه'}`)
const disabled = computed(() => props.readonly || pending.value || uploading.value || conflict.value)
async function submit() { if (disabled.value) return; emit('busy', true); const result = await save(); emit('busy', false); if (result) { emit('saved', result); dialog.value.close() } }
function busy(value) { uploading.value = value; emit('busy', value) }
function insert(asset) { editor.value?.insertContent([{ type: 'blogImage', attrs: { assetId: asset.id, alt: asset.alt } }, { type: 'paragraph' }]) }
</script>
<template>
  <BlogDialog
    ref="dialog"
    :title="title"
    :pending="pending || uploading"
    :wide="resource === 'categories'"
    @close="$emit('close')"
  >
    <form
      class="blog-stack"
      @submit.prevent="submit"
    >
      <BlogConflict
        v-if="conflict"
        :latest="latest"
        :loading="conflictLoading"
        :error="conflictError"
        :can-read="can(`${resource}.show`)"
        @inspect="inspectConflict"
        @resolve="resolveConflict"
      />
      <div class="blog-form-grid">
        <label class="blog-field blog-catalog-title"><span>عنوان</span><input
          v-model="draft.title"
          maxlength="255"
          :disabled="disabled"
          :aria-invalid="!!errors.title"
        /></label><BaseSlugField
          v-model="draft.slug"
          :title="draft.title"
          :disabled="disabled"
          :readonly="readonly"
          :invalid="!!errors.slug"
        /><label class="blog-checkbox"><input
          v-model="draft.is_active"
          type="checkbox"
          :disabled="disabled"
        />فعال باشد</label>
      </div>
      <template v-if="resource === 'series'">
        <label class="blog-field"><span>توضیحات مجموعه</span><textarea
          v-model="draft.description"
          maxlength="5000"
          :disabled="disabled"
        /></label><p class="blog-muted">
          مقاله‌های یک مجموعه را از بخش «دسته و مجموعه» در ویرایشگر مقاله مرتب کنید.
        </p>
      </template>
      <template v-else>
        <p class="blog-notice">
          دسته‌بندی تا سه سطح پشتیبانی می‌شود. دسته و والدهای آن باید برای انتشار مقاله فعال باشند.
        </p><div class="blog-form-grid">
          <div class="blog-field">
            <label>دستهٔ والد</label><BaseIdSelect
              :model-value="draft.parent_id ?? ''"
              :options="[{ value: '', label: 'بدون والد' }, ...options.filter(option => option.id !== item?.id).map(option => ({ value: option.id, label: option.title }))]"
              aria-label="دستهٔ والد"
              searchable
              search-label="جست‌وجوی دستهٔ والد"
              :disabled="disabled"
              @update:model-value="draft.parent_id = $event"
            />
          </div><label class="blog-field"><span>ترتیب نمایش</span><input
            v-model="draft.sort_order"
            inputmode="numeric"
            :disabled="disabled"
          /></label>
        </div><label class="blog-field"><span>خلاصه</span><textarea
          v-model="draft.summary"
          maxlength="1000"
          :disabled="disabled"
        /></label>
        <BaseRichTextEditor
          :key="latest?.lock_version || 0"
          ref="editor"
          v-model="draft.body_html"
          :extensions="[BlogImageExtension]"
          label="توضیحات دسته‌بندی"
          :disabled="disabled"
        >
          <template #media>
            <BaseButton
              v-if="can('assets.index') || can('assets.store')"
              variant="secondary"
              :disabled="disabled"
              @click="picker = true"
            >
              درج تصویر
            </BaseButton>
          </template>
        </BaseRichTextEditor>
        <div class="blog-form-grid">
          <label class="blog-field"><span>عنوان سئو</span><input
            v-model="draft.seo_title"
            maxlength="255"
            :disabled="disabled"
          /></label><label class="blog-field"><span>توضیحات سئو</span><textarea
            v-model="draft.seo_description"
            maxlength="1000"
            :disabled="disabled"
          /></label><BlogImageField
            v-for="field in [{ key: 'featured_asset_id', label: 'تصویر اصلی', recommendation: imageRecommendations.blogCategory }, { key: 'thumbnail_asset_id', label: 'بندانگشتی', recommendation: imageRecommendations.blogCategory }, { key: 'social_asset_id', label: 'تصویر شبکه‌های اجتماعی', recommendation: imageRecommendations.blogSocial }]"
            :key="field.key"
            v-model="draft[field.key]"
            :label="field.label"
            :recommendation="field.recommendation"
            :disabled="disabled"
            @busy="busy"
          />
        </div><label class="blog-checkbox"><input
          v-model="draft.indexable"
          type="checkbox"
          :disabled="disabled"
        />اجازهٔ نمایه‌سازی در موتورهای جست‌وجو</label>
      </template>
      <p
        v-for="(messages, key) in errors"
        :key="key"
        class="blog-field-error"
        role="alert"
      >
        {{ messages.join(' ') }}
      </p><BaseButton
        v-if="!readonly"
        type="submit"
        :disabled="disabled"
      >
        {{ pending ? 'در حال ذخیره…' : 'ذخیرهٔ تغییرات' }}
      </BaseButton>
    </form><BlogImagePicker
      v-if="picker"
      @close="picker = false"
      @select="insert"
      @busy="busy"
    />
  </BlogDialog>
</template>

<style scoped>
.blog-catalog-title { align-self: start; }
.blog-catalog-title > span { display: flex; align-items: center; min-height: 32px; }
</style>
