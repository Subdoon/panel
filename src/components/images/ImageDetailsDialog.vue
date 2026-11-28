<script setup>
import { computed, ref, watch } from 'vue'
import AdminDialog from '../admins/AdminDialog.vue'
import BaseSelect from '../base/BaseSelect.vue'
import BaseCopyButton from '../base/BaseCopyButton.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import LibraryImage from './LibraryImage.vue'
import { canUseImages, imageMetadata, imageSources } from '../../services/images.js'
import { useAdminRegion } from '../../composables/useAdminRegion.js'
import { formatApiDateTime } from '../../utils/dates.js'
import { toPersianDigits as num } from '../../utils/digits.js'

const props = defineProps({ image: { type: Object, required: true } })
defineEmits(['close'])
const { state, load } = useAdminRegion(signal => imageMetadata(props.image.id, signal), () => canUseImages('metadata'))
watch([() => props.image.id, () => canUseImages('metadata')], load, { immediate: true })
const asset = computed(() => state.data || props.image)
const sources = computed(() => imageSources(asset.value))
const selected = ref('main')
const source = computed(() => sources.value.find(item => item.name === selected.value) || sources.value[0])
</script>

<template>
  <AdminDialog
    open
    title="مشخصات تصویر"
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
      </div>
    </div>
  </AdminDialog>
</template>
