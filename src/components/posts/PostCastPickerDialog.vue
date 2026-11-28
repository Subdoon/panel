<script setup>
import { computed, watch } from 'vue'
import BaseEditorDialog from '../base/BaseEditorDialog.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseListingSearch from '../base/BaseListingSearch.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import PostCastAvatar from './PostCastAvatar.vue'
import { usePostCatalog } from '../../composables/usePostCatalog.js'
import { selectedCastMember } from '../../utils/postCast.js'
import { castTypeLabels } from '../../utils/postEditor.js'
import { postNumber } from '../../utils/posts.js'
const props = defineProps({ open: Boolean, modelValue: { type: Array, required: true }, disabled: Boolean })
const emit = defineEmits(['close', 'update:modelValue'])
const catalog = usePostCatalog('casts'), state = catalog.state
const selected = computed(() => new Set(props.modelValue.map(item => String(item.id))))
let remembered = new Map()
function toggle(item) {
  if (props.disabled) return
  const id = String(item.id), current = props.modelValue.find(value => String(value.id) === id)
  if (current) remembered.set(id, current)
  emit('update:modelValue', current ? props.modelValue.filter(value => String(value.id) !== id) : [...props.modelValue, remembered.get(id) || selectedCastMember(item)])
}
watch(() => props.open, value => { if (value) { remembered = new Map(props.modelValue.map(item => [String(item.id), item])); catalog.open() } }, { immediate: true })
watch(() => props.disabled, value => { if (value && props.open) emit('close') })
</script>
<template>
  <BaseEditorDialog
    :open="open"
    title="انتخاب بازیگران و عوامل"
    :pending="disabled"
    @close="emit('close')"
  >
    <div class="cast-picker-intro">
      <span class="cast-picker-symbol"><BaseIcon name="user" /></span><div><h3>تیم این اثر را انتخاب کنید</h3><p>با کلیک روی هر نفر، انتخاب یا حذف می‌شود. تغییرات با ذخیره پست ثبت می‌شوند.</p></div>
    </div>
    <BaseListingSearch
      v-if="catalog.allowed.value"
      :model-value="state.query"
      label="جست‌وجوی بازیگر یا عامل"
      placeholder="نام فارسی یا اصلی را بنویسید…"
      :maxlength="255"
      :disabled="disabled"
      @search="catalog.search"
    />
    <p
      class="cast-picker-count"
      role="status"
    >
      {{ postNumber(modelValue.length) }} نفر انتخاب شده‌اند
    </p>
    <div
      v-if="state.loading && !state.items.length"
      class="cast-picker-grid"
      role="status"
      aria-label="در حال دریافت عوامل"
    >
      <BaseSkeleton
        v-for="index in 6"
        :key="index"
        style="height: 100px"
      />
    </div>
    <BaseErrorState
      v-if="state.error"
      :message="state.error"
      @retry="catalog.load()"
    />
    <BaseEmptyState
      v-else-if="catalog.allowed.value && state.loaded && !state.items.length"
      title="عاملی پیدا نشد"
      description="نام دیگری را جست‌وجو کنید؛ نام فارسی و اصلی هر دو قابل جست‌وجو هستند."
      compact
    />
    <div
      v-if="state.items.length"
      class="cast-picker-grid"
    >
      <button
        v-for="item in state.items"
        :key="item.id"
        type="button"
        class="cast-picker-person"
        :class="{ 'is-selected': selected.has(String(item.id)) }"
        :aria-pressed="selected.has(String(item.id))"
        :aria-label="`${selected.has(String(item.id)) ? 'حذف' : 'انتخاب'} ${item.name_fa || item.name}`"
        :disabled="disabled"
        @click="toggle(item)"
      >
        <PostCastAvatar :src="item.avatar || ''" /><span class="cast-person-copy"><strong dir="auto">{{ item.name_fa || item.name }}</strong><small
          v-if="item.name_fa"
          dir="auto"
        >{{ item.name }}</small><small>{{ castTypeLabels[item.cast_type] || 'عامل اثر' }}</small></span><BaseIcon :name="selected.has(String(item.id)) ? 'tick-circle' : 'add'" />
      </button>
    </div>
    <p
      v-if="!catalog.allowed.value"
      class="editor-relation-note"
    >
      مجوز جست‌وجوی عوامل را ندارید. از بخش «افزودن با شناسه» در فرم استفاده کنید.
    </p>
    <BaseButton
      v-if="state.page < state.lastPage"
      variant="secondary"
      :disabled="disabled || state.loading"
      @click="catalog.load({ more: true })"
    >
      {{ state.loading ? 'در حال دریافت…' : 'دریافت افراد بیشتر' }}
    </BaseButton>
    <div class="cast-picker-done">
      <span>نام نقش و تعداد قسمت را پس از انتخاب در فرم مشخص کنید.</span><BaseButton
        :disabled="disabled"
        @click="emit('close')"
      >
        اتمام انتخاب
      </BaseButton>
    </div>
  </BaseEditorDialog>
</template>
