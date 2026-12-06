<script setup>
import { ref } from 'vue'
import BaseButton from '../components/base/BaseButton.vue'
import BaseCard from '../components/base/BaseCard.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import BaseEditorDialog from '../components/base/BaseEditorDialog.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import CatalogImageAddForm from '../components/images/CatalogImageAddForm.vue'
import CatalogImageBrowser from '../components/images/CatalogImageBrowser.vue'
import { canUseCatalogImages, deleteCatalogImage } from '../services/catalogImages.js'
import { toast } from '../services/toast.js'
import '../styles/posts.css'
import '../styles/management.css'
import '../styles/admins.css'

const browser = ref(null)
const addOpen = ref(false)
const adding = ref(false)
const target = ref(null)
const deleting = ref(false)
const deleteError = ref('')
function uploaded() {
  addOpen.value = false
  browser.value?.refresh()
}
function askDelete(image) {
  target.value = image
  deleteError.value = ''
}
async function confirmDelete() {
  if (deleting.value || !target.value || !canUseCatalogImages('delete')) return
  deleting.value = true
  deleteError.value = ''
  try {
    await deleteCatalogImage(target.value.id)
    target.value = null
    toast.success('تصویر از گالری حذف شد.')
    browser.value?.refresh(true)
  } catch (error) {
    deleteError.value = error.message
    if (error.status === 404 || error.status === 409) browser.value?.refresh()
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <BaseCard class="posts-library">
    <header class="posts-library-heading">
      <div class="posts-library-title">
        <span class="posts-library-emblem"><BaseIcon name="gallery" /></span>
        <div><h2>گالری کاورها و پوسترها</h2></div>
      </div>
      <BaseButton
        v-if="canUseCatalogImages('add')"
        @click="addOpen = true"
      >
        <BaseIcon name="add" /> افزودن تصویر
      </BaseButton>
    </header>
    <CatalogImageBrowser
      ref="browser"
      class="catalog-page-browser"
      :disabled="deleting"
      @delete="askDelete"
    />
    <BaseEditorDialog
      :open="addOpen"
      :pending="adding"
      title="افزودن کاور یا پوستر"
      @close="addOpen = false"
    >
      <CatalogImageAddForm
        v-if="addOpen && canUseCatalogImages('add')"
        @pending="adding = $event"
        @added="uploaded"
      />
    </BaseEditorDialog>
    <BaseConfirmDialog
      :open="Boolean(target)"
      :pending="deleting"
      title="حذف تصویر از گالری"
      :description="target ? 'تصویر «' + target.name + '» و اندازه‌های آن حذف می‌شوند.' : ''"
      confirm-label="حذف تصویر"
      danger
      @confirm="confirmDelete"
      @cancel="target = null"
    >
      <p
        v-if="deleteError"
        class="field-error"
        role="alert"
      >
        {{ deleteError }}
      </p>
    </BaseConfirmDialog>
  </BaseCard>
</template>

<style scoped>
.catalog-page-browser { padding: 0 24px 24px; }
.catalog-page-browser :deep(.posts-type-tabs) { padding-inline: 0; }
@media (max-width: 640px) {
  .catalog-page-browser { padding-inline: 12px; }
}
</style>