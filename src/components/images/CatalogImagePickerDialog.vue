<script setup>
import { computed, ref } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseEditorDialog from '../base/BaseEditorDialog.vue'
import CatalogImageAddForm from './CatalogImageAddForm.vue'
import CatalogImageBrowser from './CatalogImageBrowser.vue'
import { canUseCatalogImages } from '../../services/catalogImages.js'

const props = defineProps({ open: Boolean, kind: { type: String, required: true }, title: { type: String, required: true } })
const emit = defineEmits(['close', 'select', 'pending'])
const listing = computed(() => canUseCatalogImages('list'))
const adding = computed(() => canUseCatalogImages('add'))
const addingView = ref(false)
const pending = ref(false)
function setPending(value) {
  pending.value = value
  emit('pending', value)
}
function select(image) {
  emit('select', image)
  addingView.value = false
}
function close() {
  emit('close')
  addingView.value = false
}
</script>

<template>
  <BaseEditorDialog
    :open="open"
    :pending="pending"
    :title="title"
    @close="close"
  >
    <template v-if="open">
      <div
        v-if="listing && adding"
        class="catalog-picker-actions"
      >
        <BaseButton
          :variant="!addingView ? 'primary' : 'secondary'"
          :aria-pressed="!addingView"
          :disabled="pending"
          @click="addingView = false"
        >
          انتخاب از گالری
        </BaseButton>
        <BaseButton
          :variant="addingView ? 'primary' : 'secondary'"
          :aria-pressed="addingView"
          :disabled="pending"
          @click="addingView = true"
        >
          افزودن تصویر تازه
        </BaseButton>
      </div>
      <CatalogImageAddForm
        v-if="adding"
        v-show="addingView || !listing"
        :kind="props.kind"
        @added="select"
        @pending="setPending"
      />
      <CatalogImageBrowser
        v-if="listing"
        v-show="!addingView || !adding"
        picker
        :kind="props.kind"
        :disabled="pending"
        @select="select"
      />
    </template>
  </BaseEditorDialog>
</template>

<style scoped>
.catalog-picker-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-block-end: 14px; }
</style>
