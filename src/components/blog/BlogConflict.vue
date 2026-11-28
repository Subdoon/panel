<script setup>
import { computed } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BlogRichContent from './BlogRichContent.vue'
import { toPersianDigits as num } from '../../utils/digits.js'
const props = defineProps({ latest: { type: Object, default: null }, loading: Boolean, error: { type: String, default: '' }, canRead: Boolean })
defineEmits(['inspect', 'resolve'])
const document = computed(() => props.latest?.draft || props.latest?.document || props.latest || {})
const fields = computed(() => Object.entries({ slug: 'نامک', summary: 'خلاصه', author_name: 'نویسنده', description: 'توضیحات', primary_category_id: 'شناسهٔ دستهٔ اصلی', category_ids: 'شناسهٔ دسته‌های تکمیلی', parent_id: 'شناسهٔ والد', is_active: 'فعال', sort_order: 'ترتیب نمایش', series_id: 'شناسهٔ مجموعه', series_position: 'ترتیب در مجموعه', tags: 'برچسب‌ها', key_points: 'نکته‌های کلیدی', seo_title: 'عنوان سئو', seo_description: 'توضیحات سئو', indexable: 'نمایه‌سازی', featured_asset_id: 'تصویر اصلی', thumbnail_asset_id: 'بندانگشتی', social_asset_id: 'تصویر شبکه‌های اجتماعی', related_mode: 'روش پیشنهاد مرتبط‌ها', related_ids: 'شناسهٔ مرتبط‌ها', related_fill: 'تکمیل خودکار مرتبط‌ها', rejection_reason: 'دلیل بررسی' }).filter(([key]) => key in document.value))
function display(value) { return typeof value === 'boolean' ? value ? 'بله' : 'خیر' : Array.isArray(value) ? value.join('، ') || '—' : value === 'auto' ? 'خودکار' : value === 'manual' ? 'دستی' : value ?? '—' }
</script>
<template>
  <section
    class="blog-notice blog-notice--warning"
    role="alert"
  >
    <strong>نسخهٔ سرور تغییر کرده است؛ نوشتهٔ شما حفظ شده است.</strong><p>برای ادامه، نسخهٔ تازه را بررسی کنید و خودتان دربارهٔ جایگزینی تصمیم بگیرید.</p>
    <p v-if="!canRead">
      برای دریافت نسخهٔ تازه مجوز مشاهده لازم است. متن خود را نگه دارید و پس از دریافت دسترسی دوباره اقدام کنید.
    </p>
    <BaseButton
      v-else-if="!latest"
      variant="secondary"
      :disabled="loading"
      @click="$emit('inspect')"
    >
      {{ loading ? 'در حال دریافت…' : 'بررسی نسخهٔ تازه' }}
    </BaseButton>
    <p v-if="error">
      {{ error }}
    </p>
    <template v-if="latest">
      <p>نسخهٔ {{ num(latest.lock_version) }} · {{ latest.title || latest.body }}</p><div class="blog-conflict-preview">
        <dl class="blog-conflict-fields">
          <template
            v-for="[key, label] in fields"
            :key="key"
          >
            <dt>{{ label }}</dt><dd dir="auto">
              {{ display(document[key]) }}
            </dd>
          </template>
        </dl><p v-if="document.body">
          {{ document.body }}
        </p><BlogRichContent
          v-if="document.body_html"
          :html="document.body_html"
        />
      </div><div class="blog-actions">
        <BaseButton
          variant="secondary"
          @click="$emit('resolve', false)"
        >
          جایگزینی با نسخهٔ سرور
        </BaseButton><BaseButton @click="$emit('resolve', true)">
          حفظ نوشتهٔ من روی نسخهٔ تازه
        </BaseButton>
      </div><small>پس از انتخاب، ذخیرهٔ دوباره به اقدام شما نیاز دارد.</small>
    </template>
  </section>
</template>
