<script setup>
import { computed, ref, useId } from 'vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import { settingDirty } from '../../utils/settings.js'
import { formatApiDateTime } from '../../utils/dates.js'

const props = defineProps({ field: { type: Object, required: true }, state: { type: Object, required: true }, editable: Boolean })
const emit = defineEmits(['edit', 'word-input', 'add-word', 'save', 'reset', 'retry'])
const wordInput = ref(null)
const id = useId()
const dirty = computed(() => settingDirty(props.state))
const disabled = computed(() => !props.editable || props.state.loading || props.state.pending || !props.state.ready)
const control = computed(() => ({ id, disabled: disabled.value, 'aria-labelledby': `${id}-label`, 'aria-invalid': Boolean(props.state.error), 'aria-describedby': `${id}-hint${props.state.error ? ` ${id}-error` : ''}` }))
function enterWord(event) {
  if (event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  emit('add-word')
}
function removeWord(index) {
  emit('edit', props.state.input.filter((_, i) => i !== index))
  wordInput.value?.focus({ preventScroll: true })
}
</script>

<template>
  <form
    class="setting-editor"
    :class="{ 'is-dirty': dirty }"
    :data-setting-key="field.key"
    :aria-busy="state.loading || state.pending"
    @submit.prevent="emit('save')"
  >
    <div class="setting-editor__heading">
      <div class="setting-editor__copy">
        <label
          :id="`${id}-label`"
          :for="id"
        >{{ field.title }}</label>
        <p :id="`${id}-hint`">
          {{ field.description }}
        </p>
      </div>
      <span
        v-if="dirty"
        class="setting-editor__badge is-draft"
      >ذخیره‌نشده</span>
      <span
        v-else-if="state.missing"
        class="setting-editor__badge"
      >هنوز ثبت نشده</span>
    </div>
    <div
      v-if="state.loading || (!state.ready && !state.loadError)"
      class="setting-editor__loading"
      :class="{ 'setting-editor__loading--code': field.code }"
      role="status"
      aria-label="در حال دریافت تنظیم"
    >
      <BaseSkeleton :style="{ height: field.code ? '220px' : ['textarea', 'words'].includes(field.control) ? '120px' : '46px', width: '100%' }" />
    </div>
    <div
      v-else-if="state.loadError"
      class="setting-editor__load-error"
      role="alert"
    >
      <p>{{ state.loadError }}</p>
      <BaseButton
        v-if="state.status !== 403"
        variant="secondary"
        @click="emit('retry')"
      >
        تلاش دوباره
      </BaseButton>
    </div>
    <template v-else>
      <p
        v-if="state.unread"
        class="setting-editor__meta"
      >
        مجوز خواندن این گزینه را ندارید. با ذخیره، مقدار واردشده جایگزین مقدار فعلی می‌شود.
      </p>
      <div class="setting-editor__controls">
        <div
          v-if="field.type === 'boolean'"
          class="setting-editor__boolean"
        >
          <button
            v-bind="control"
            type="button"
            role="switch"
            class="setting-editor__switch"
            :aria-checked="state.input === true"
            @click="emit('edit', state.input !== true)"
          >
            <span />
          </button>
          <span>{{ state.input === null ? 'تعیین نشده' : state.input ? 'فعال' : 'غیرفعال' }}</span>
        </div>
        <div
          v-else-if="field.control === 'words'"
          class="setting-editor__textarea-wrap setting-editor__words"
        >
          <textarea
            v-if="editable"
            ref="wordInput"
            v-bind="control"
            :value="state.wordDraft"
            rows="2"
            dir="auto"
            enterkeyhint="enter"
            @input="emit('word-input', $event.target.value)"
            @keydown.enter="enterWord"
          />
          <ul
            v-if="state.input.length"
            class="setting-editor__chips"
            :aria-labelledby="`${id}-label`"
          >
            <li
              v-for="(word, index) in state.input"
              :key="index"
            >
              <bdi>{{ word }}</bdi>
              <button
                v-if="editable"
                type="button"
                :disabled="disabled"
                :aria-label="`حذف «${word}»`"
                @click="removeWord(index)"
              >
                ×
              </button>
            </li>
          </ul>
          <p
            v-else-if="!state.unread"
            class="setting-editor__meta"
          >
            فهرست خالی است.
          </p>
        </div>
        <div
          v-else-if="field.control === 'textarea'"
          class="setting-editor__textarea-wrap"
        >
          <textarea
            v-bind="control"
            :value="state.input"
            :dir="field.dir || 'rtl'"
            :class="{ 'setting-editor__code': field.code }"
            :rows="field.code ? 8 : 4"
            :spellcheck="field.code ? false : undefined"
            :autocapitalize="field.code ? 'off' : undefined"
            autocomplete="off"
            :placeholder="field.placeholder"
            @input="emit('edit', $event.target.value)"
          />
        </div>
        <div
          v-else
          class="setting-editor__input-wrap"
        >
          <input
            v-bind="control"
            :value="state.input"
            type="text"
            :dir="field.dir || 'rtl'"
            :inputmode="field.url ? 'url' : 'text'"
            autocomplete="off"
            spellcheck="false"
            :placeholder="field.placeholder"
            @input="emit('edit', $event.target.value)"
          />
        </div>
        <BaseButton
          v-if="editable"
          type="submit"
          class="setting-editor__save"
          :disabled="disabled || (!dirty && !state.missing && !state.unread)"
        >
          <BaseIcon name="tick-circle" />{{ state.pending ? 'در حال ذخیره…' : 'ذخیره' }}
        </BaseButton>
        <button
          v-if="dirty && editable"
          type="button"
          class="setting-editor__reset"
          :disabled="disabled"
          @click="emit('reset')"
        >
          بازگردانی
        </button>
      </div>
      <div class="setting-editor__meta">
        <span v-if="state.resource?.updated_at">آخرین تغییر: <bdi>{{ formatApiDateTime(state.resource.updated_at) }}</bdi></span>
        <span v-if="!editable">دسترسی فقط برای مشاهده</span>
      </div>
      <p
        v-if="state.error"
        :id="`${id}-error`"
        class="setting-editor__error"
        role="alert"
      >
        {{ state.error }}
      </p>
    </template>
  </form>
</template>
