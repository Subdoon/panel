<script setup>
import { onMounted, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseSelect from '../base/BaseSelect.vue'
import BaseIdSelect from '../base/BaseIdSelect.vue'
import BaseRichTextEditor from '../base/BaseRichTextEditor.vue'
import BaseSlugField from '../base/BaseSlugField.vue'
import BlogImageField from './BlogImageField.vue'
import BlogImagePicker from './BlogImagePicker.vue'
import BlogTocEditor from './BlogTocEditor.vue'
import BlogIdCollection from './BlogIdCollection.vue'
import { useBlogAccess } from '../../composables/useBlog.js'
import { listBlog } from '../../services/blog.js'
import { BlogImageExtension } from '../../utils/blogImageExtension.js'
import { imageRecommendations } from '../../config/imageRecommendations.js'
const props = defineProps({ draft: { type: Object, required: true }, postId: { type: Number, default: null }, disabled: Boolean, errors: { type: Object, default: () => ({}) } })
const emit = defineEmits(['change', 'busy'])
const can = useBlogAccess(), tab = ref('content'), editor = ref(null), picker = ref(false), categories = ref([]), series = ref([]), lookupError = ref('')
function set(key, value) { emit('change', key, value) }
const tags = ref(props.draft.tags.join('، ')), points = ref(props.draft.key_points.join('\n'))
async function lookups() {
  lookupError.value = ''
  const results = await Promise.allSettled([can('categories.index') ? listBlog('categories', { perPage: 100 }) : null, can('series.index') ? listBlog('series', { perPage: 100 }) : null])
  if (results[0].status === 'fulfilled') categories.value = results[0].value?.data || []
  if (results[1].status === 'fulfilled') series.value = results[1].value?.data || []
  if (results.some(result => result.status === 'rejected')) lookupError.value = 'گزینه‌ها کامل دریافت نشدند. شناسهٔ دستی قابل استفاده است.'
}
function insert(asset) { editor.value?.insertContent([{ type: 'blogImage', attrs: { assetId: asset.id, alt: asset.alt } }, { type: 'paragraph' }]) }
onMounted(lookups)
</script>
<template>
  <div class="blog-stack">
    <div class="blog-panel">
      <div
        class="blog-tabs"
        aria-label="بخش‌های ویرایش مقاله"
      >
        <button
          v-for="item in [{ key: 'content', label: 'متن مقاله' }, { key: 'organize', label: 'دسته و مجموعه' }, { key: 'seo', label: 'سئو و تصاویر' }, { key: 'related', label: 'محتوای مرتبط' }]"
          :key="item.key"
          type="button"
          :aria-pressed="tab === item.key"
          @click="tab = item.key"
        >
          {{ item.label }}
        </button>
      </div>
    </div>
    <section
      v-show="tab === 'content'"
      class="blog-stack"
      aria-label="محتوای مقاله"
    >
      <div class="blog-panel blog-stack">
        <label class="blog-field"><span>عنوان مقاله</span><input
          :value="draft.title"
          :disabled="disabled"
          maxlength="255"
          placeholder="یک عنوان روشن و خواندنی بنویسید…"
          :aria-invalid="!!errors.title"
          @input="set('title', $event.target.value)"
        /></label><BaseSlugField
          :model-value="draft.slug"
          :title="draft.title"
          :disabled="disabled"
          :invalid="!!errors.slug"
          hint="نامک‌های استفاده‌شده رزرو می‌مانند."
          @update:model-value="set('slug', $event)"
        /><label class="blog-field"><span>خلاصهٔ مقاله</span><textarea
          :value="draft.summary"
          :disabled="disabled"
          maxlength="1000"
          placeholder="چکیده‌ای که خواننده را با موضوع آشنا می‌کند…"
          @input="set('summary', $event.target.value)"
        /></label>
      </div>
      <BaseRichTextEditor
        ref="editor"
        :model-value="draft.body_html"
        :disabled="disabled"
        :extensions="[BlogImageExtension]"
        label="متن مقاله"
        @update:model-value="set('body_html', $event)"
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
      <BlogTocEditor
        :html="draft.body_html"
        :model-value="draft.toc_overrides"
        :disabled="disabled"
        @update:model-value="set('toc_overrides', $event)"
      />
      <div class="blog-panel">
        <label class="blog-field"><span>نکته‌های کلیدی</span><textarea
          v-model="points"
          :disabled="disabled"
          placeholder="هر نکته در یک خط؛ حداکثر ۲۰ نکته"
          @input="set('key_points', $event.target.value.split('\n').filter(item => item.trim()))"
        /></label>
      </div>
    </section>
    <section
      v-show="tab === 'organize'"
      class="blog-panel blog-form-grid"
      aria-label="ساختار مقاله"
    >
      <label class="blog-field blog-full"><span>نام نویسنده</span><input
        :value="draft.author_name"
        :disabled="disabled"
        maxlength="150"
        @input="set('author_name', $event.target.value)"
      /></label>
      <div class="blog-field">
        <label>دستهٔ اصلی</label><BaseIdSelect
          :model-value="draft.primary_category_id ?? ''"
          :disabled="disabled"
          :options="[{ value: '', label: 'بدون دسته' }, ...categories.map(item => ({ value: item.id, label: item.title + (item.is_active ? '' : ' · غیرفعال') }))]"
          aria-label="دستهٔ اصلی"
          searchable
          search-label="جست‌وجوی دستهٔ اصلی"
          @update:model-value="set('primary_category_id', $event)"
        />
      </div>
      <BlogIdCollection
        :model-value="draft.category_ids"
        :options="categories"
        label="دسته‌های تکمیلی"
        :disabled="disabled"
        @update:model-value="set('category_ids', $event)"
      />
      <div class="blog-field">
        <label>مجموعه</label><BaseIdSelect
          :model-value="draft.series_id ?? ''"
          :disabled="disabled"
          :options="[{ value: '', label: 'بدون مجموعه' }, ...series.map(item => ({ value: item.id, label: item.title + (item.is_active ? '' : ' · غیرفعال') }))]"
          aria-label="مجموعه"
          searchable
          search-label="جست‌وجوی مجموعه"
          @update:model-value="set('series_id', $event)"
        />
      </div>
      <label class="blog-field"><span>ترتیب در مجموعه</span><input
        :value="draft.series_position"
        :disabled="disabled"
        inputmode="numeric"
        @input="set('series_position', $event.target.value)"
      /></label>
      <label class="blog-field blog-full"><span>برچسب‌ها</span><input
        v-model="tags"
        :disabled="disabled"
        placeholder="سینما، نقد فیلم، راهنما"
        @input="set('tags', $event.target.value.split(/[,،]/u).map(item => item.trim()).filter(Boolean))"
      /><small>برچسب‌ها را با ویرگول جدا کنید؛ حداکثر ۲۰ مورد.</small></label>
      <p class="blog-muted blog-full">
        گزینه‌ها از ۱۰۰ مورد نخست فهرست دریافت می‌شوند؛ برای موارد دیگر شناسه را دستی وارد کنید.
      </p><p
        v-if="lookupError"
        class="blog-muted blog-full"
      >
        {{ lookupError }} <button
          class="blog-text-button"
          type="button"
          @click="lookups"
        >
          دریافت دوباره
        </button>
      </p>
    </section>
    <section
      v-show="tab === 'seo'"
      class="blog-panel blog-stack"
      aria-label="سئو و تصاویر مقاله"
    >
      <h2>پیش‌نمایش نتیجهٔ جست‌وجو</h2><div class="blog-notice">
        <strong style="color: var(--primary)">{{ draft.seo_title || draft.title || 'عنوان مقاله' }}</strong><p>{{ draft.seo_description || draft.summary || 'توضیح کوتاه مقاله در این قسمت نمایش داده می‌شود.' }}</p><small>این نمایش تقریبی است.</small>
      </div>
      <label class="blog-field"><span>عنوان سئو</span><input
        :value="draft.seo_title"
        :disabled="disabled"
        maxlength="255"
        @input="set('seo_title', $event.target.value)"
      /></label><label class="blog-field"><span>توضیحات سئو</span><textarea
        :value="draft.seo_description"
        :disabled="disabled"
        maxlength="1000"
        @input="set('seo_description', $event.target.value)"
      /></label><label class="blog-checkbox"><input
        :checked="draft.indexable"
        :disabled="disabled"
        type="checkbox"
        @change="set('indexable', $event.target.checked)"
      />نمایه‌سازی در موتورهای جست‌وجو مجاز باشد</label>
      <div class="blog-form-grid">
        <BlogImageField
          v-for="item in [{ key: 'featured_asset_id', label: 'تصویر اصلی', recommendation: imageRecommendations.blogPostCover }, { key: 'thumbnail_asset_id', label: 'تصویر بندانگشتی', recommendation: imageRecommendations.blogThumbnail }, { key: 'social_asset_id', label: 'تصویر شبکه‌های اجتماعی', recommendation: imageRecommendations.blogSocial }]"
          :key="item.key"
          :model-value="draft[item.key]"
          :label="item.label"
          :recommendation="item.recommendation"
          :disabled="disabled"
          @update:model-value="set(item.key, $event)"
          @busy="emit('busy', $event)"
        />
      </div>
    </section>
    <section
      v-show="tab === 'related'"
      class="blog-panel blog-stack"
      aria-label="مقاله‌های مرتبط"
    >
      <h2>مسیر مطالعهٔ خواننده</h2><div class="blog-field">
        <label>روش انتخاب مقاله‌های مرتبط</label><BaseSelect
          :model-value="draft.related_mode"
          :disabled="disabled"
          :options="[{ value: 'auto', label: 'انتخاب خودکار' }, { value: 'manual', label: 'انتخاب دستی' }]"
          aria-label="روش انتخاب مرتبط‌ها"
          @update:model-value="set('related_mode', $event)"
        />
      </div><BlogIdCollection
        v-if="draft.related_mode === 'manual'"
        :model-value="draft.related_ids"
        post-search
        :exclude-id="postId"
        :max="6"
        label="مقاله‌های مرتبط به ترتیب نمایش"
        :disabled="disabled"
        @update:model-value="set('related_ids', $event)"
      /><label class="blog-checkbox"><input
        :checked="draft.related_fill"
        :disabled="disabled"
        type="checkbox"
        @change="set('related_fill', $event.target.checked)"
      />جای خالی فهرست دستی با پیشنهادهای خودکار تکمیل شود</label>
    </section>
    <BlogImagePicker
      v-if="picker"
      @close="picker = false"
      @select="insert"
      @busy="emit('busy', $event)"
    />
  </div>
</template>
