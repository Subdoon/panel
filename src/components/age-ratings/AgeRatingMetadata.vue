<script setup>
import { computed } from 'vue'
import BaseCard from '../base/BaseCard.vue'
import BaseIcon from '../base/BaseIcon.vue'
import { ageRatingNumber } from '../../utils/ageRatings.js'
const props = defineProps({ metadata: { type: [Object, Array], default: () => ({}) } })
const labels = { seo_title: 'عنوان سئو', seo_description: 'توضیحات سئو', seo_keywords: 'کلیدواژه‌ها', seo_canonical_url: 'نشانی اصلی صفحه', html_content: 'محتوای صفحه' }
const entries = computed(() => Object.entries(props.metadata || {}).map(([key, value]) => ({
  key, label: labels[key] || 'داده تکمیلی',
  value: value === null || value === '' ? 'ثبت نشده' : typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value),
})))
</script>
<template>
  <BaseCard class="age-rating-form-card age-rating-metadata">
    <details>
      <summary><BaseIcon name="info-circle" /><span>داده‌های تکمیلی ثبت‌شده<small>{{ ageRatingNumber(entries.length) }} مورد · فقط برای مشاهده</small></span><BaseIcon name="arrow-down-01" /></summary>
      <dl v-if="entries.length">
        <div
          v-for="entry in entries"
          :key="entry.key"
        >
          <dt>{{ entry.label }}<bdi dir="ltr">{{ entry.key }}</bdi></dt><dd><pre dir="auto">{{ entry.value }}</pre></dd>
        </div>
      </dl><p v-else>
        هنوز داده تکمیلی برای این رده سنی ثبت نشده است.
      </p>
    </details>
  </BaseCard>
</template>
