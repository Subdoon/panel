<script setup>
import { computed, ref, useId } from 'vue'
import BaseFilterDialog from '../base/BaseFilterDialog.vue'
import BaseCheckbox from '../base/BaseCheckbox.vue'
import BaseSelect from '../base/BaseSelect.vue'
import BaseIcon from '../base/BaseIcon.vue'
import { normalizePostFilters, postFilterDefaults, postNumber, postStatuses, postTypes, postSortOptions, postSortDirections } from '../../utils/posts.js'
const props = defineProps({ filters: { type: Object, required: true } })
const emit = defineEmits(['apply'])
const draft = ref({}), errors = ref({}), id = useId()
const activeCount = computed(() => ['post_types', 'statuses', 'age_rating_id', 'release_year', 'imdb_id', 'title', 'slug', 'sort', 'direction', 'per_page'].filter(key => props.filters[key] !== postFilterDefaults[key]).length)
const pageSizes = computed(() => [...new Set([20, 50, 100, draft.value.per_page].filter(Boolean))].sort((a, b) => a - b).map(value => ({ value, label: `${postNumber(value)} پست` })))
const fields = [
  { key: 'age_rating_id', label: 'شناسهٔ رده سنی', placeholder: 'شناسهٔ رده سنی', dir: 'ltr', inputmode: 'numeric' },
  { key: 'release_year', label: 'سال انتشار (میلادی)', placeholder: 'مثلاً ۲۰۲۶', inputmode: 'numeric' },
  { key: 'imdb_id', label: 'شناسه دقیق IMDb', placeholder: 'tt1234567', dir: 'ltr' },
  { key: 'title', label: 'عنوان فیلم یا سریال', placeholder: 'عنوان فارسی، اصلی یا ترجمه‌شده' },
  { key: 'slug', label: 'نامک', placeholder: 'بخشی از نامک', dir: 'ltr' },
]
function setDraft(values) {
  draft.value = { ...values, post_types: values.post_types.split(',').filter(Boolean), statuses: values.statuses.split(',').filter(Boolean) }
  errors.value = {}
}
function apply(action) {
  try { emit('apply', normalizePostFilters({ ...draft.value, q: props.filters.q })); errors.value = {} }
  catch (error) { errors.value = error.errors || {}; action.keepOpen() }
}
</script>

<template>
  <BaseFilterDialog
    title="فیلترها و مرتب‌سازی پست‌ها"
    dialog-class="posts-filter-dialog"
    description=""
    :active-count="activeCount"
    @open="setDraft(filters)"
    @reset="setDraft(postFilterDefaults)"
    @apply="apply"
  >
    <fieldset
      v-for="group in [{ key: 'post_types', label: 'نوع محتوا', options: postTypes }, { key: 'statuses', label: 'وضعیت انتشار', options: postStatuses }]"
      :key="group.key"
      class="posts-filter-group posts-filter-choices"
    >
      <legend>{{ group.label }}</legend>
      <div class="posts-filter-options">
        <BaseCheckbox
          v-for="option in group.options"
          :key="option.value"
          v-model="draft[group.key]"
          :value="option.value"
        >
          {{ option.label }}
        </BaseCheckbox>
      </div>
      <p
        v-if="errors[group.key]"
        class="listing-validation"
        role="alert"
      >
        {{ errors[group.key] }}
      </p>
    </fieldset>
    <section class="posts-filter-section">
      <h3><BaseIcon name="search-normal" />مشخصات محتوا</h3>
      <div class="posts-filter-grid">
        <div
          v-for="field in fields"
          :key="field.key"
          class="management-filter-field"
        >
          <label :for="`${id}-${field.key}`">{{ field.label }}</label>
          <input
            :id="`${id}-${field.key}`"
            v-model="draft[field.key]"
            :dir="field.dir"
            :inputmode="field.inputmode"
            :placeholder="field.placeholder"
            :maxlength="field.key === 'imdb_id' ? 32 : 255"
            :aria-invalid="Boolean(errors[field.key])"
            :aria-describedby="errors[field.key] ? `${id}-${field.key}-error` : undefined"
          />
          <p
            v-if="errors[field.key]"
            :id="`${id}-${field.key}-error`"
            class="listing-validation"
            role="alert"
          >
            {{ errors[field.key] }}
          </p>
        </div>
      </div>
    </section>
    <section class="posts-filter-section">
      <h3><BaseIcon name="setting-2" />ترتیب نمایش</h3>
      <div class="posts-filter-grid posts-filter-sort-grid">
        <div
          v-for="field in [{ key: 'sort', label: 'مرتب‌سازی بر اساس', options: postSortOptions }, { key: 'direction', label: 'جهت مرتب‌سازی', options: postSortDirections }, { key: 'per_page', label: 'تعداد در صفحه', options: pageSizes }]"
          :key="field.key"
          class="management-filter-field"
        >
          <label :for="`${id}-${field.key}`">{{ field.label }}</label>
          <BaseSelect
            :id="`${id}-${field.key}`"
            v-model="draft[field.key]"
            :options="field.options"
            :aria-invalid="Boolean(errors[field.key])"
            :aria-describedby="errors[field.key] ? `${id}-${field.key}-error` : undefined"
          />
          <p
            v-if="errors[field.key]"
            :id="`${id}-${field.key}-error`"
            class="listing-validation"
            role="alert"
          >
            {{ errors[field.key] }}
          </p>
        </div>
      </div>
    </section>
  </BaseFilterDialog>
</template>
<style scoped>
.posts-filter-group { min-width: 0; padding: 0; margin: 0; border: 0; }
legend { padding: 0; margin-bottom: 8px; color: var(--text-secondary); font-size: 11px; font-weight: 600; }
.posts-filter-options { display: flex; flex-wrap: wrap; gap: 2px 12px; }
.posts-filter-section { grid-column: 1 / -1; min-width: 0; padding-block-start: 14px; border-top: 1px solid var(--border); }
.posts-filter-section h3 { display: flex; align-items: center; gap: 6px; margin: 0 0 12px; color: var(--text); font-size: 11px; font-weight: 700; }
.posts-filter-section h3 .iconsax-icon { width: 16px; height: 16px; color: var(--primary); }
.posts-filter-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.posts-filter-sort-grid { grid-template-columns: 1.3fr 1fr 1fr; }
.management-filter-field { display: grid; align-content: start; gap: 6px; min-width: 0; }
@media (max-width: 520px) { .posts-filter-sort-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .posts-filter-sort-grid > :first-child { grid-column: 1 / -1; } }
@media (max-width: 360px) { .posts-filter-grid { grid-template-columns: minmax(0, 1fr); } }
</style>

<style>
.posts-filter-dialog .listing-filter-fields { gap: 16px; padding-block: 16px; }
.posts-filter-dialog .listing-filter-fields label { font-size: 10px; }
.posts-filter-dialog .listing-filter-fields :is(input:not([type='checkbox']), .base-select-trigger) { min-height: 38px; padding: 7px 10px; border-radius: 9px; font-size: 11px; }
.posts-filter-dialog .listing-filter-fields .base-checkbox { display: inline-flex; min-height: 34px; gap: 7px; font-size: 10px; }
.posts-filter-dialog .listing-filter-footer { padding-top: 12px; }
@media (max-width: 760px) { .posts-filter-dialog .listing-filter-fields { grid-template-columns: minmax(0, 1fr); gap: 12px; } }
</style>
