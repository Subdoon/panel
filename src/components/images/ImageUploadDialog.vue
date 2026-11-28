<script setup>
import { computed, onScopeDispose, reactive, ref } from 'vue'
import AdminDialog from '../admins/AdminDialog.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseCheckbox from '../base/BaseCheckbox.vue'
import BaseFormField from '../base/BaseFormField.vue'
import { canUseImages, uploadImage } from '../../services/images.js'
import { toast } from '../../services/toast.js'

const emit = defineEmits(['close', 'uploaded'])
const file = ref(null), alt = ref(''), caption = ref(''), preview = ref('')
const width = ref(0), height = ref(0), cropEnabled = ref(false)
const crop = reactive({ x: 0, y: 0, width: 1, height: 1 })
const fields = { x: 'فاصله از چپ', y: 'فاصله از بالا', width: 'عرض', height: 'ارتفاع' }
const dirty = computed(() => Boolean(file.value || alt.value || caption.value))
const pending = ref(false), checking = ref(false), errors = ref({}), message = ref('')
let disposed = false
function clearPreview() {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = ''
}
onScopeDispose(() => { disposed = true; clearPreview() })

async function choose(event) {
  clearPreview()
  const selected = event.target.files[0]
  file.value = selected || null
  errors.value = {}
  message.value = ''
  width.value = height.value = 0
  cropEnabled.value = checking.value = false
  if (!selected) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type) || selected.size > 5 * 1024 * 1024) {
    errors.value.image = 'فایل JPEG، PNG یا WebP با حجم حداکثر ۵ مِبی‌بایت انتخاب کنید.'
    return
  }
  checking.value = true
  const img = new Image()
  preview.value = URL.createObjectURL(selected)
  img.src = preview.value
  try {
    await img.decode()
    if (disposed || selected !== file.value) return
    if (img.naturalWidth * img.naturalHeight > 16_000_000) throw new Error()
    width.value = img.naturalWidth
    height.value = img.naturalHeight
    Object.assign(crop, { x: 0, y: 0, width: width.value, height: height.value })
  } catch {
    if (!disposed && selected === file.value) {
      clearPreview()
      errors.value.image = 'تصویر باید خوانا و حداکثر ۱۶ میلیون پیکسل باشد.'
    }
  } finally { if (selected === file.value) checking.value = false }
}
async function submit() {
  if (pending.value || checking.value || !canUseImages('upload')) return
  const validation = {}
  if (!width.value) validation.image = errors.value.image || 'یک تصویر معتبر انتخاب کنید.'
  if (!alt.value.trim()) validation.alt = 'متن جایگزین تصویر را وارد کنید.'
  if (cropEnabled.value) {
    for (const key of Object.keys(fields)) {
      if (!Number.isInteger(crop[key]) || crop[key] < (['x', 'y'].includes(key) ? 0 : 1)) {
        validation[`crop.${key}`] = 'عدد صحیح در محدودهٔ تصویر وارد کنید.'
      }
    }
    if (crop.x + crop.width > width.value || crop.y + crop.height > height.value) validation.crop = 'محدودهٔ برش باید داخل تصویر باشد.'
  }
  errors.value = validation
  message.value = ''
  if (Object.keys(validation).length) return
  pending.value = true
  try {
    await uploadImage({ file: file.value, alt: alt.value, caption: caption.value, crop: cropEnabled.value ? crop : null })
    if (!disposed) {
      toast.success('تصویر در کتابخانه ثبت شد.')
      emit('uploaded')
    }
  } catch (error) {
    if (!disposed) {
      errors.value = error.errors || {}
      message.value = error.message
    }
  } finally { pending.value = false }
}
</script>

<template>
  <AdminDialog
    open
    title="بارگذاری تصویر"
    :dirty="dirty"
    :pending="pending"
    @close="emit('close')"
  >
    <template #default="{ close }">
      <form
        novalidate
        @submit.prevent="submit"
      >
        <fieldset
          :disabled="pending"
          class="image-upload-fields"
        >
          <BaseFormField
            v-slot="{ control }"
            label="فایل تصویر"
            required
            :error="errors.image"
            hint="JPEG، PNG یا WebP تا ۵ مِبی‌بایت و ۱۶ میلیون پیکسل"
          >
            <input
              v-bind="control"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              @change="choose"
            />
          </BaseFormField>
          <img
            v-if="preview && width"
            class="image-upload-preview"
            :src="preview"
            :alt="alt || 'پیش‌نمایش فایل انتخاب‌شده'"
          />
          <BaseFormField
            v-slot="{ control }"
            label="متن جایگزین"
            required
            :error="errors.alt"
          >
            <input
              v-bind="control"
              v-model="alt"
              maxlength="255"
            />
          </BaseFormField>
          <BaseFormField
            v-slot="{ control }"
            label="توضیح تصویر"
            :error="errors.caption"
          >
            <input
              v-bind="control"
              v-model="caption"
              maxlength="255"
            />
          </BaseFormField>
          <BaseCheckbox
            v-if="width"
            v-model="cropEnabled"
          >
            برش نسخهٔ بندانگشتی
          </BaseCheckbox>
          <div
            v-if="cropEnabled"
            class="image-crop-fields"
          >
            <BaseFormField
              v-for="(label, key) in fields"
              :key="key"
              v-slot="{ control }"
              :label="label"
              :error="errors[`crop.${key}`]"
            >
              <input
                v-bind="control"
                v-model.number="crop[key]"
                type="number"
                dir="ltr"
                :min="['x', 'y'].includes(key) ? 0 : 1"
                step="1"
              />
            </BaseFormField>
          </div>
          <p
            v-if="errors.crop || message"
            class="admins-inline-error"
            role="alert"
          >
            {{ [errors.crop, message].flat().filter(Boolean).join(' ') }}
          </p>
        </fieldset>
        <footer class="image-dialog-actions">
          <BaseButton
            type="submit"
            :disabled="pending || checking"
          >
            {{ pending ? 'در حال بارگذاری…' : 'بارگذاری' }}
          </BaseButton>
          <BaseButton
            variant="secondary"
            :disabled="pending"
            @click="close"
          >
            انصراف
          </BaseButton>
        </footer>
      </form>
    </template>
  </AdminDialog>
</template>
