<script setup>
import { reactive, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import { uploadBlogAsset } from '../../services/blog.js'
import { toast } from '../../services/toast.js'
import { useBlogAccess } from '../../composables/useBlog.js'
import { normalizeDigits } from '../../utils/digits.js'
const emit = defineEmits(['uploaded', 'busy'])
const can = useBlogAccess(), file = ref(null), alt = ref(''), caption = ref(''), pending = ref(false), errors = ref({}), fileInput = ref(null)
const cropping = ref(false), crop = reactive({ x: '0', y: '0', width: '', height: '' })
async function submit() {
  if (pending.value || !can('assets.store')) return
  errors.value = {}
  if (!file.value || !['image/jpeg', 'image/png', 'image/webp'].includes(file.value.type) || !file.value.size || file.value.size > 5 * 1024 * 1024) errors.value.image = ['تصویر JPEG، PNG یا WebP با حجم حداکثر ۵ مگابایت انتخاب کنید.']
  if (!alt.value.trim()) errors.value.alt = ['متن جایگزین تصویر را وارد کنید.']
  const cropValues = cropping.value ? Object.fromEntries(Object.entries(crop).map(([key, value]) => [key, Number(normalizeDigits(value))])) : null
  if (cropValues && Object.entries(cropValues).some(([key, value]) => !/^\d+$/.test(normalizeDigits(crop[key]).trim()) || !Number.isSafeInteger(value) || value < (['x', 'y'].includes(key) ? 0 : 1))) errors.value.crop = ['مختصات باید عدد صحیح نامنفی و عرض و ارتفاع باید عدد صحیح مثبت باشند.']
  if (Object.keys(errors.value).length) return
  pending.value = true; emit('busy', true)
  try {
    const image = await createImageBitmap(file.value).catch(() => null)
    if (!image) { errors.value.image = ['فایل تصویر قابل خواندن نیست. یک تصویر سالم انتخاب کنید.']; return }
    const width = image.width, height = image.height, pixels = width * height; image.close()
    if (pixels > 16000000) { errors.value.image = ['تصویر باید حداکثر ۱۶ میلیون پیکسل داشته باشد.']; return }
    if (cropValues && (cropValues.x + cropValues.width > width || cropValues.y + cropValues.height > height)) { errors.value.crop = ['ناحیهٔ برش باید داخل ابعاد تصویر باشد.']; return }
    const asset = await uploadBlogAsset(file.value, { alt: alt.value.trim(), caption: caption.value.trim(), ...(cropValues ? { crop: cropValues } : {}) })
    toast.success('تصویر در گالری بلاگ ذخیره شد.'); file.value = null; alt.value = ''; caption.value = ''; if (fileInput.value) fileInput.value.value = ''; emit('uploaded', asset)
  } catch (cause) { errors.value = cause.errors || {}; toast.apiError(cause, 'بارگذاری تصویر انجام نشد.') }
  finally { pending.value = false; emit('busy', false) }
}
</script>
<template>
  <form
    class="blog-stack"
    @submit.prevent="submit"
  >
    <p class="blog-muted">
      JPEG، PNG یا WebP تا ۵ مگابایت و ۱۶ میلیون پیکسل. نسخه‌های بهینه را سرور تولید می‌کند.
    </p>
    <label class="blog-field"><span>فایل تصویر</span><input
      ref="fileInput"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      :disabled="pending"
      :aria-invalid="!!errors.image"
      @change="file = $event.target.files[0] || null"
    /></label>
    <label class="blog-field"><span>متن جایگزین</span><input
      v-model="alt"
      maxlength="255"
      :disabled="pending"
      placeholder="توصیف کوتاه و روشن تصویر"
      :aria-invalid="!!errors.alt"
    /></label>
    <label class="blog-field"><span>توضیح زیر تصویر · اختیاری</span><input
      v-model="caption"
      maxlength="255"
      :disabled="pending"
    /></label>
    <label class="blog-checkbox"><input
      v-model="cropping"
      type="checkbox"
      :disabled="pending"
    />برش دلخواه بندانگشتی</label><div
      v-if="cropping"
      class="blog-form-grid"
    >
      <label
        v-for="field in [{ key: 'x', label: 'فاصله از چپ · پیکسل' }, { key: 'y', label: 'فاصله از بالا · پیکسل' }, { key: 'width', label: 'عرض برش · پیکسل' }, { key: 'height', label: 'ارتفاع برش · پیکسل' }]"
        :key="field.key"
        class="blog-field"
      ><span>{{ field.label }}</span><input
        v-model="crop[field.key]"
        inputmode="numeric"
        :disabled="pending"
      /></label><p class="blog-muted blog-full">
        برش فقط روی بندانگشتی اعمال می‌شود؛ تصویر اصلی کامل باقی می‌ماند.
      </p>
    </div>
    <p
      v-for="(messages, key) in errors"
      :key="key"
      class="blog-field-error"
      role="alert"
    >
      {{ messages.join(' ') }}
    </p>
    <BaseButton
      type="submit"
      :disabled="pending"
    >
      {{ pending ? 'در حال بارگذاری…' : 'بارگذاری تصویر' }}
    </BaseButton>
  </form>
</template>
