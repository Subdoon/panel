<script setup>
import { computed, nextTick, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseIdSelect from '../base/BaseIdSelect.vue'
import PostCastAvatar from './PostCastAvatar.vue'
import PostCastPickerDialog from './PostCastPickerDialog.vue'
import { groupPostCast } from '../../utils/postCast.js'
import { postNumber } from '../../utils/posts.js'
import { normalizeDigits } from '../../utils/digits.js'
const props = defineProps({ modelValue: { type: Array, required: true }, removable: Boolean, errors: { type: Object, default: () => ({}) }, disabled: Boolean, editable: Boolean, series: Boolean })
const emit = defineEmits(['update:modelValue'])
const pickerOpen = ref(false), query = ref(''), candidate = ref(''), localError = ref(''), root = ref(null)
const locked = computed(() => props.disabled || !props.editable)
const groups = computed(() => groupPostCast(props.modelValue, query.value))
const groupError = computed(() => [props.errors['relations.cast']].flat().filter(Boolean).join(' '))
function edit(index, key, value) { if (!locked.value) emit('update:modelValue', props.modelValue.map((item, i) => i === index ? { ...item, [key]: value } : item)) }
async function remove(id) {
  if (props.disabled || !(props.removable || props.editable)) return
  emit('update:modelValue', props.modelValue.filter(item => String(item.id) !== String(id)))
  await nextTick(); root.value?.querySelector('.cast-add-button')?.focus({ preventScroll: true })
}
function addId() {
  if (locked.value) return
  const id = normalizeDigits(String(candidate.value)).trim()
  if (!/^[1-9]\d*$/.test(id)) { localError.value = 'شناسه معتبر وارد کنید.'; return }
  if (props.modelValue.some(item => String(item.id) === id)) { localError.value = 'این فرد قبلاً انتخاب شده است.'; return }
  emit('update:modelValue', [...props.modelValue, { id, name: `شناسه ${id}`, character_name: '', episode_count: '' }])
  candidate.value = ''; localError.value = ''
}
</script>
<template>
  <section
    ref="root"
    class="post-cast-section"
    aria-label="بازیگران و عوامل اثر"
  >
    <header class="post-cast-header">
      <div><span class="management-eyebrow">تیم اثر</span><h3>بازیگران و عوامل <small>{{ postNumber(modelValue.length) }} نفر</small></h3><p>افراد را انتخاب کنید و جزئیات حضورشان را در همین بخش تکمیل کنید.</p></div><BaseButton
        v-if="editable"
        class="cast-add-button"
        :disabled="locked"
        @click="pickerOpen = true"
      >
        <BaseIcon name="add" />افزودن عوامل
      </BaseButton>
    </header>
    <p
      v-if="groupError"
      class="field-error"
      role="alert"
    >
      {{ groupError }}
    </p>
    <BaseFormField
      v-if="modelValue.length > 4"
      v-slot="{ control }"
      label="جست‌وجو در افراد انتخاب‌شده"
    >
      <input
        v-bind="control"
        v-model="query"
        type="search"
        placeholder="نام فرد یا نام نقش…"
      />
    </BaseFormField>
    <div
      v-if="!modelValue.length"
      class="cast-selection-empty"
    >
      <BaseIcon name="user" /><strong>تیم این اثر هنوز انتخاب نشده است</strong><p>{{ editable ? 'چند نفر را هم‌زمان از جست‌وجوی تصویری اضافه کنید.' : 'هیچ عاملی برای این پست ثبت نشده است.' }}</p>
    </div>
    <p
      v-else-if="!groups.length"
      class="editor-relation-note"
    >
      در افراد انتخاب‌شده نتیجه‌ای پیدا نشد.
    </p>
    <section
      v-for="group in groups"
      :key="group.key"
      class="cast-selected-group"
      :aria-label="group.label"
    >
      <header><h4>{{ group.label }}</h4><span>{{ postNumber(group.items.length) }} نفر</span></header>
      <div class="cast-selected-grid">
        <article
          v-for="item in group.items"
          :key="item.id"
          class="cast-selected-person"
        >
          <div class="cast-selected-identity">
            <PostCastAvatar :src="item.avatar || ''" /><div class="cast-person-copy">
              <strong dir="auto">{{ item.name_fa || item.name }}</strong><small
                v-if="item.name_fa"
                dir="auto"
              >{{ item.name }}</small><small v-if="item.character_name">در نقش {{ item.character_name }}</small>
            </div><button
              v-if="editable || removable"
              type="button"
              class="cast-remove-button"
              :disabled="disabled"
              :aria-label="`حذف ${item.name_fa || item.name} از عوامل`"
              @click="remove(item.id)"
            >
              <BaseIcon name="close-circle" />
            </button>
          </div>
          <details
            :open="Boolean(errors[`relations.cast.${item.index}.character_name`] || errors[`relations.cast.${item.index}.episode_count`] || errors[`relations.cast.${item.index}.id`])"
            class="cast-credit-details"
          >
            <summary>جزئیات حضور <span v-if="item.episode_count">{{ postNumber(item.episode_count) }} قسمت</span></summary><div class="admin-form-grid">
              <BaseFormField
                v-slot="{ control }"
                label="نام نقش"
                :error="errors[`relations.cast.${item.index}.character_name`] || errors[`relations.cast.${item.index}.id`]"
              >
                <input
                  v-bind="control"
                  :value="item.character_name"
                  :disabled="locked"
                  maxlength="255"
                  placeholder="نام شخصیت در اثر"
                  @input="edit(item.index, 'character_name', $event.target.value)"
                />
              </BaseFormField>
              <BaseFormField
                v-if="series || item.episode_count"
                v-slot="{ control }"
                label="تعداد قسمت حضور"
                :error="errors[`relations.cast.${item.index}.episode_count`]"
              >
                <input
                  v-bind="control"
                  :value="item.episode_count"
                  :disabled="locked"
                  dir="ltr"
                  inputmode="numeric"
                  placeholder="تعداد قسمت"
                  @input="edit(item.index, 'episode_count', $event.target.value)"
                />
              </BaseFormField>
            </div>
          </details>
        </article>
      </div>
    </section>
    <details
      v-if="editable"
      class="cast-manual-entry"
    >
      <summary>افزودن با شناسه</summary><div class="editor-relation-add">
        <BaseFormField
          v-slot="{ control }"
          label="شناسه عامل"
          :error="localError"
          hint="در صورتی که شناسه دقیق فرد را دارید."
        >
          <BaseIdSelect
            v-bind="control"
            v-model="candidate"
            aria-label="شناسه عامل"
            :disabled="locked"
            :options="[]"
          />
        </BaseFormField><BaseButton
          variant="secondary"
          :disabled="locked || !candidate"
          @click="addId"
        >
          افزودن شناسه
        </BaseButton>
      </div>
    </details>
    <PostCastPickerDialog
      :open="pickerOpen"
      :model-value="modelValue"
      :disabled="locked"
      @close="pickerOpen = false"
      @update:model-value="!locked && emit('update:modelValue', $event)"
    />
  </section>
</template>
