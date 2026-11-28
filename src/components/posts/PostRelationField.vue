<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseIdSelect from '../base/BaseIdSelect.vue'
import BaseFormField from '../base/BaseFormField.vue'
import { usePostCatalog } from '../../composables/usePostCatalog.js'
import { normalizeDigits } from '../../utils/digits.js'
import { postNumber } from '../../utils/posts.js'
const props = defineProps({ modelValue: { type: Array, required: true }, relation: { type: Object, required: true }, removable: Boolean, errors: { type: Object, default: () => ({}) }, disabled: Boolean, editable: { type: Boolean, default: true } })
const emit = defineEmits(['update:modelValue'])
const { state, allowed, load, search, open } = usePostCatalog(props.relation.endpoint)
const candidate = ref(''), localError = ref(''), root = ref(null)
const locked = computed(() => props.disabled || !props.editable)
const selectedIds = computed(() => new Set(props.modelValue.map(item => String(item.id))))
const options = computed(() => state.items.filter(item => !selectedIds.value.has(String(item.id))).map(item => ({ value: String(item.id), label: item.name })))
const groupError = computed(() => Object.entries(props.errors).filter(([key]) => key === `relations.${props.relation.key}` || key.startsWith(`relations.${props.relation.key}.`)).flatMap(([, value]) => [value].flat()).join(' '))
const candidateItem = computed(() => state.items.find(item => String(item.id) === String(candidate.value)))
const icon = computed(() => ({ genres: 'category', countries: 'global', languages: 'note-text', streaming_channels: 'monitor' })[props.relation.key])
function add() {
  if (locked.value) return
  const id = normalizeDigits(String(candidate.value)).trim()
  if (!/^[1-9]\d*$/.test(id)) { localError.value = 'شناسه معتبر وارد کنید.'; return }
  if (selectedIds.value.has(id)) { localError.value = 'این گزینه قبلاً انتخاب شده است.'; return }
  emit('update:modelValue', [...props.modelValue, { id, name: candidateItem.value?.name || `شناسه ${id}` }])
  candidate.value = ''; localError.value = ''
}
watch(candidate, () => { localError.value = ''; if (candidateItem.value) add() })
async function remove(index) {
  if (props.disabled || !(props.removable || props.editable)) return
  emit('update:modelValue', props.modelValue.filter((_, i) => i !== index))
  await nextTick(); root.value?.querySelector('[role="combobox"]')?.focus({ preventScroll: true })
}
</script>
<template>
  <section
    ref="root"
    class="editor-relation-group"
    :aria-label="relation.label"
  >
    <div class="editor-relation-heading">
      <span class="taxonomy-symbol"><BaseIcon :name="icon" /></span><h4>{{ relation.label }}</h4><span>{{ postNumber(modelValue.length) }} انتخاب</span>
    </div>
    <BaseFormField
      v-if="editable"
      v-slot="{ control }"
      :label="`انتخاب ${relation.label}`"
      :error="localError || groupError"
      :hint="allowed ? 'جست‌وجو و انتخاب کنید؛ هر گزینه بلافاصله اضافه می‌شود.' : 'مجوز جست‌وجو ندارید؛ شناسه را دستی وارد کنید.'"
    >
      <BaseIdSelect
        v-bind="control"
        v-model="candidate"
        :aria-label="`انتخاب ${relation.label}`"
        :options="options"
        :disabled="locked"
        searchable
        remote
        :loading="state.loading"
        :error="state.error"
        :has-more="allowed && state.page < state.lastPage"
        :search-query="state.query"
        @open="open"
        @search="search"
        @search-submit="load()"
        @load-more="load({ more: true })"
        @retry="load()"
      />
    </BaseFormField>
    <BaseButton
      v-if="candidate && !candidateItem && editable"
      variant="secondary"
      :disabled="locked"
      @click="add"
    >
      افزودن شناسه
    </BaseButton>
    <p
      v-if="!modelValue.length"
      class="taxonomy-empty"
    >
      هنوز موردی انتخاب نشده است.
    </p>
    <ul
      v-else
      class="editor-relation-chips"
      :aria-label="`${relation.label} انتخاب‌شده`"
    >
      <li
        v-for="(item, index) in modelValue"
        :key="item.id"
      >
        <span dir="auto">{{ item.name }}</span><button
          v-if="editable || removable"
          type="button"
          :disabled="disabled"
          :aria-label="`حذف ${item.name} از ${relation.label}`"
          @click="remove(index)"
        >
          <BaseIcon name="close-circle" />
        </button>
      </li>
    </ul>
    <p
      v-if="!editable"
      class="editor-relation-note"
    >
      مجوز ویرایش این بخش را ندارید.
    </p>
  </section>
</template>
