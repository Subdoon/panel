<script setup>
import { computed, onScopeDispose, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIdSelect from '../base/BaseIdSelect.vue'
import { useBlogAccess } from '../../composables/useBlog.js'
import { listBlog } from '../../services/blog.js'
import { normalizeDigits, toPersianDigits as num } from '../../utils/digits.js'
const props = defineProps({ modelValue: { type: Array, default: () => [] }, options: { type: Array, default: () => [] }, label: { type: String, required: true }, max: { type: Number, default: 20 }, disabled: Boolean, postSearch: Boolean, excludeId: { type: Number, default: null } })
const emit = defineEmits(['update:modelValue'])
const can = useBlogAccess(), selected = ref(''), validation = ref(''), fetched = ref([]), known = ref({}), query = ref(''), loading = ref(false), error = ref(''), page = ref(0), hasMore = ref(false)
const remote = computed(() => props.postSearch && can('posts.index'))
const choices = computed(() => (props.postSearch ? fetched.value : props.options).filter(item => item.id !== props.excludeId && !props.modelValue.includes(item.id)).map(item => ({ value: item.id, label: item.title })))
let generation = 0, timer
async function search(nextPage = 1) {
  if (!remote.value) return
  const current = ++generation; loading.value = true; error.value = ''
  try {
    const result = await listBlog('posts', { page: nextPage, perPage: 20, filters: { q: query.value.trim() } })
    if (current !== generation) return
    fetched.value = nextPage === 1 ? result.data : [...fetched.value, ...result.data]; page.value = result.meta.current_page; hasMore.value = page.value < result.meta.last_page
    result.data.forEach(item => { known.value[item.id] = item.title })
  } catch (cause) { if (current === generation) error.value = cause.message }
  finally { if (current === generation) loading.value = false }
}
function queryChanged(value) { query.value = value; generation++; clearTimeout(timer); timer = setTimeout(() => search(), 300) }
function add() {
  const value = normalizeDigits(String(selected.value)).trim(), id = Number(value)
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id) || id === props.excludeId) { validation.value = 'شناسهٔ معتبر و متفاوت از مقالهٔ جاری وارد کنید.'; return }
  if (props.modelValue.includes(id)) { validation.value = 'این مورد قبلاً انتخاب شده است.'; return }
  if (props.modelValue.length >= props.max) { validation.value = `حداکثر ${num(props.max)} مورد مجاز است.`; return }
  validation.value = ''; emit('update:modelValue', [...props.modelValue, id]); selected.value = ''
}
function title(id) { return props.options.find(item => item.id === id)?.title || known.value[id] || `شناسهٔ ${num(id)}` }
onScopeDispose(() => { generation++; clearTimeout(timer) })
</script>
<template>
  <div class="blog-field blog-id-collection">
    <span>{{ label }}</span><div class="blog-id-entry">
      <BaseIdSelect
        v-model="selected"
        :aria-label="label"
        :options="choices"
        :disabled="disabled || modelValue.length >= max"
        :searchable="remote || !!options.length"
        :remote="remote"
        :loading="loading"
        :error="error"
        :has-more="hasMore"
        :search-label="`جست‌وجو در ${label}`"
        :search-placeholder="postSearch ? 'عنوان مقاله…' : 'عنوان را جست‌وجو کنید…'"
        @open="remote && !page && search()"
        @search="queryChanged"
        @search-submit="search()"
        @retry="search()"
        @load-more="search(page + 1)"
      /><BaseButton
        variant="secondary"
        :disabled="disabled || !selected || modelValue.length >= max"
        @click="add"
      >
        افزودن
      </BaseButton>
    </div><div
      v-if="modelValue.length"
      class="blog-id-chips"
    >
      <span
        v-for="(id, index) in modelValue"
        :key="id"
      ><small v-if="postSearch">{{ num(index + 1) }}.</small>{{ title(id) }}<button
        type="button"
        :disabled="disabled"
        :aria-label="`حذف ${title(id)}`"
        @click="$emit('update:modelValue', modelValue.filter(value => value !== id))"
      >×</button></span>
    </div><small>حداکثر {{ num(max) }} مورد؛ برای گزینه‌های دیگر «ورود دستی شناسه» را انتخاب کنید.</small><p
      v-if="validation"
      class="blog-field-error"
      role="alert"
    >
      {{ validation }}
    </p>
  </div>
</template>
