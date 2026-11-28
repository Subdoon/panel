<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue'
import AdminDialog from '../admins/AdminDialog.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseConfirmDialog from '../base/BaseConfirmDialog.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseSelect from '../base/BaseSelect.vue'
import BaseCopyButton from '../base/BaseCopyButton.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import LibraryImage from './LibraryImage.vue'
import { canUseImages, deleteImage, imageMetadata, imageSources, renameImage } from '../../services/images.js'
import { toast } from '../../services/toast.js'
import { useAdminRegion } from '../../composables/useAdminRegion.js'
import { formatApiDateTime } from '../../utils/dates.js'
import { toPersianDigits as num } from '../../utils/digits.js'

const props = defineProps({ image: { type: Object, required: true } })
const emit = defineEmits(['close', 'changed'])
const { state, load } = useAdminRegion(signal => imageMetadata(props.image.id, signal), () => canUseImages('metadata'))
watch([() => props.image.id, () => canUseImages('metadata')], load, { immediate: true })
const asset = computed(() => state.data || props.image)
const sources = computed(() => imageSources(asset.value))
const selected = ref('main')
const source = computed(() => sources.value.find(item => item.name === selected.value) || sources.value[0])
const editing = ref(false), confirming = ref(false), pending = ref(false)
const title = ref(''), titleError = ref(''), message = ref('')
const dirty = computed(() => editing.value && title.value.trim() !== asset.value.title)
let disposed = false
onScopeDispose(() => { disposed = true })

function editTitle() {
  title.value = asset.value.title
  titleError.value = message.value = ''
  editing.value = true
}
async function submit(deleting) {
  if (pending.value || !canUseImages(deleting ? 'delete' : 'rename')) return
  message.value = titleError.value = ''
  if (!deleting && !title.value.trim()) {
    titleError.value = 'عنوان تصویر را وارد کنید.'
    return
  }
  pending.value = true
  try {
    if (deleting) await deleteImage(asset.value.id)
    else await renameImage(asset.value.id, title.value.trim())
    if (!disposed) {
      toast.success(deleting ? 'تصویر حذف شد.' : 'عنوان تصویر ذخیره شد.')
      emit('changed')
    }
  } catch (error) {
    if (!disposed) {
      titleError.value = error.errors?.title || ''
      message.value = titleError.value ? '' : error.message
    }
  } finally { pending.value = false }
}
</script>

<template>
  <AdminDialog
    open
    title="مشخصات تصویر"
    :pending="pending"
    :dirty="dirty"
    @close="$emit('close')"
  >
    <div class="image-details-layout">
      <div
        v-if="source"
        class="image-preview-stage"
      >
        <LibraryImage
          retryable
          :source="source"
          :alt="asset.alt"
        />
        <BaseSelect
          :model-value="source.name"
          :options="sources.map(item => ({ value: item.name, label: item.label }))"
          aria-label="نسخهٔ تصویر"
          @update:model-value="selected = $event"
        />
        <small
          v-if="source.width"
          dir="ltr"
        >{{ num(source.width) }} × {{ num(source.height) }} · {{ num(source.bytes) }} B</small>
      </div>
      <div>
        <BaseSkeleton
          v-if="state.loading"
          style="height: 32px"
        />
        <BaseErrorState
          v-else-if="state.error"
          :message="state.error"
          :retryable="state.status !== 403"
          @retry="load"
        />
        <dl class="image-metadata">
          <div><dt>عنوان</dt><dd>{{ asset.title }}</dd></div>
          <div><dt>نام فایل</dt><dd><bdi>{{ asset.original_name || '—' }}</bdi></dd></div>
          <div><dt>متن جایگزین</dt><dd>{{ asset.alt }}</dd></div>
          <div><dt>توضیح تصویر</dt><dd>{{ asset.caption || '—' }}</dd></div>
          <div>
            <dt>ابعاد اصلی</dt><dd dir="ltr">
              {{ num(asset.width) }} × {{ num(asset.height) }}
            </dd>
          </div>
          <div>
            <dt>نوع فایل</dt><dd dir="ltr">
              {{ asset.mime_type }}
            </dd>
          </div>
          <div><dt>تاریخ ثبت</dt><dd>{{ formatApiDateTime(asset.created_at) }}</dd></div>
          <div>
            <dt>شناسه</dt><dd>
              <bdi dir="ltr">{{ asset.id }}</bdi> <BaseCopyButton
                :value="asset.id"
                label="شناسهٔ تصویر"
              />
            </dd>
          </div>
        </dl>
        <div
          v-for="[label, value] in [['لینک کامل فایل', asset.public_url], ['لینک مدیریتی فایل', asset.url], ['مسیر ذخیره‌سازی', asset.storage_path]]"
          :key="label"
          class="image-copy-field"
        >
          <span>{{ label }}</span>
          <div>
            <bdi dir="ltr">{{ value || '—' }}</bdi><BaseCopyButton
              :value="value"
              :label="label"
            />
          </div>
        </div>
        <small class="image-link-hint">لینک عمومی وقتی باز می‌شود که تصویر در محتوای قابل‌مشاهدهٔ بلاگ استفاده شده باشد.</small>
      </div>
    </div>
    <form
      v-if="editing && canUseImages('rename')"
      class="image-title-form"
      @submit.prevent="submit(false)"
    >
      <BaseFormField
        v-slot="{ control }"
        label="عنوان تصویر"
        :error="titleError"
        required
      >
        <input
          v-bind="control"
          v-model="title"
          dir="auto"
          maxlength="255"
          :disabled="pending"
        />
      </BaseFormField>
      <footer class="image-dialog-actions">
        <BaseButton
          type="submit"
          :disabled="pending"
        >
          ذخیره عنوان
        </BaseButton>
        <BaseButton
          variant="secondary"
          :disabled="pending"
          @click="editing = false; message = ''"
        >
          انصراف
        </BaseButton>
      </footer>
    </form>
    <footer
      v-else-if="canUseImages('rename') || canUseImages('delete')"
      class="image-dialog-actions"
    >
      <BaseButton
        v-if="canUseImages('rename')"
        @click="editTitle"
      >
        ویرایش عنوان
      </BaseButton>
      <BaseButton
        v-if="canUseImages('delete')"
        variant="secondary"
        class="image-delete-action"
        @click="confirming = true; message = ''"
      >
        حذف فایل
      </BaseButton>
    </footer>
    <p
      v-if="message && !confirming"
      class="admins-inline-error"
      role="alert"
    >
      {{ message }}
    </p>
  </AdminDialog>
  <BaseConfirmDialog
    :open="confirming && canUseImages('delete')"
    :pending="pending"
    danger
    title="حذف فایل تصویر"
    :description="`فایل «${asset.title}» و همهٔ اندازه‌های آن برای همیشه حذف شوند؟`"
    confirm-label="حذف فایل"
    @confirm="submit(true)"
    @cancel="confirming = false; message = ''"
  >
    <p
      v-if="message"
      class="admins-inline-error"
      role="alert"
    >
      {{ message }}
    </p>
  </BaseConfirmDialog>
</template>
