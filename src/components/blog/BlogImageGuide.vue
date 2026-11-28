<script setup>
import { computed } from 'vue'
import { imageRatioLabel } from '../../utils/imageRatio.js'
import { toPersianDigits } from '../../utils/digits.js'

const props = defineProps({ recommendation: { type: Object, default: null } })
const dimensions = computed(() => props.recommendation?.size.map(toPersianDigits).join(' × ') || '')
</script>

<template>
  <div
    v-if="recommendation"
    class="blog-image-guide"
  >
    <p class="blog-image-guide-heading">
      نسبت پیشنهادی فایل (عرض به ارتفاع)
      <bdi dir="ltr">{{ imageRatioLabel(recommendation.ratio) }}</bdi>
      <span>{{ recommendation.orientation }}</span>
    </p>
    <p>ابعاد پیشنهادی: <bdi dir="ltr">{{ dimensions }}</bdi> پیکسل</p>
    <p
      v-for="display in recommendation.displays"
      :key="display.label"
    >
      {{ display.label }}: <bdi dir="ltr">{{ imageRatioLabel(display.ratio) }}</bdi>
    </p>
    <p v-if="recommendation.note">
      {{ recommendation.note }}
    </p>
    <p>این راهنما انتخاب یا ذخیرهٔ تصویر با نسبت دیگر را محدود نمی‌کند.</p>
  </div>
</template>

<style scoped>
.blog-image-guide { display: grid; gap: 7px; min-width: 0; padding: 12px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface-soft); color: var(--text-secondary); font-size: 11px; line-height: 2; }
.blog-image-guide p { margin: 0; }
.blog-image-guide-heading { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.blog-image-guide-heading > bdi { padding: 2px 8px; border-radius: 6px; background: var(--primary-light); color: var(--primary); font-weight: 700; }
.blog-image-guide-heading > span { font-size: 10px; }
</style>
