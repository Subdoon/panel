<script setup>
import { onScopeDispose, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseSelect from '../base/BaseSelect.vue'
import { addCatalogImage, catalogImageKinds } from '../../services/catalogImages.js'
import { toast } from '../../services/toast.js'

const props = defineProps({ kind: { type: String, default: '' } })
const emit = defineEmits(['added', 'pending'])
const selectedKind = ref(props.kind || 'cover')
const mode = ref('file')
const file = ref(null)
const sourceUrl = ref('')
const name = ref('')
const pending = ref(false)
const errors = ref({})
const message = ref('')
let request
onScopeDispose(() => request?.abort())

function setMode(value) {
  mode.value = value
  errors.value = {}
  message.value = ''
}

async function submit() {
  if (pending.value) return
  errors.value = {}
  message.value = ''
  if (mode.value === 'file' && !file.value) {
    errors.value = { image: 'فایل تصویر را انتخاب کنید.' }
    return
  }
  if (mode.value === 'file' && file.value.size > 5 * 1024 * 1024) {
    errors.value = { image: 'حجم تصویر باید حداکثر ۵ مِبی‌بایت باشد.' }
    return
  }
  if (mode.value === 'url' && !sourceUrl.value.trim()) {
    errors.value = { source_url: 'لینک مستقیم تصویر را وارد کنید.' }
    return
  }
  const current = new AbortController()
  request = current
  pending.value = true
  emit('pending', true)
  try {
    const image = await addCatalogImage({
      kind: props.kind || selectedKind.value,
      file: mode.value === 'file' ? file.value : null,
      sourceUrl: sourceUrl.value.trim(),
      name: name.value.trim(),
    }, current.signal)
    if (!current.signal.aborted) {
      toast.success('تصویر به گالری اضافه شد.')
      emit('added', image)
    }
  } catch (error) {
    if (!current.signal.aborted) {
      errors.value = error.errors || {}
      message.value = error.message
    }
  } finally {
    pending.value = false
    emit('pending', false)
  }
}
</script>

<template>
  <form
    class="catalog-add-form"
    novalidate
    @submit.prevent="submit"
  >
    <fieldset :disabled="pending">
      <legend class="sr-only">
        افزودن تصویر
      </legend>
      <BaseFormField
        v-if="!kind"
        v-slot="{ control }"
        label="نوع تصویر"
        :error="errors.kind"
      >
        <BaseSelect
          v-bind="control"
          v-model="selectedKind"
          :options="catalogImageKinds"
        />
      </BaseFormField>
      <div
        class="catalog-add-actions"
        role="group"
        aria-label="روش افزودن تصویر"
      >
        <BaseButton
          :variant="mode === 'file' ? 'primary' : 'secondary'"
          :aria-pressed="mode === 'file'"
          @click="setMode('file')"
        >
          آپلود فایل
        </BaseButton>
        <BaseButton
          :variant="mode === 'url' ? 'primary' : 'secondary'"
          :aria-pressed="mode === 'url'"
          @click="setMode('url')"
        >
          افزودن از لینک
        </BaseButton>
      </div>
      <BaseFormField
        v-show="mode === 'file'"
        v-slot="{ control }"
        label="فایل تصویر"
        hint="JPEG، PNG یا WebP تا ۵ مِبی‌بایت"
        :error="errors.image"
      >
        <input
          v-bind="control"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          @change="file = $event.target.files[0] ?? null"
        />
      </BaseFormField>
      <BaseFormField
        v-if="mode === 'url'"
        v-slot="{ control }"
        label="لینک مستقیم تصویر"
        :error="errors.source_url"
      >
        <input
          v-bind="control"
          v-model="sourceUrl"
          type="url"
          maxlength="2048"
          dir="ltr"
          placeholder="https://…"
        />
      </BaseFormField>
      <BaseFormField
        v-slot="{ control }"
        label="نام تصویر"
        hint="اختیاری، برای جست‌وجو در گالری"
        :error="errors.name"
      >
        <input
          v-bind="control"
          v-model="name"
          maxlength="255"
        />
      </BaseFormField>
      <p
        v-if="message"
        class="field-error"
        role="alert"
      >
        {{ message }}
      </p>
    </fieldset>
    <div class="catalog-add-actions">
      <BaseButton
        type="submit"
        :disabled="pending"
      >
        {{ pending ? 'در حال ذخیره تصویر…' : 'افزودن تصویر' }}
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.catalog-add-form, .catalog-add-form fieldset { display: grid; min-width: 0; gap: 14px; }
.catalog-add-form fieldset { padding: 0; border: 0; margin: 0; }
.catalog-add-actions { display: flex; flex-wrap: wrap; gap: 8px; }
</style>
