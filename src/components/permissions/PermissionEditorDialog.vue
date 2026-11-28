<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseConfirmDialog from '../base/BaseConfirmDialog.vue'
import BaseCopyButton from '../base/BaseCopyButton.vue'
import PermissionMethodBadge from './PermissionMethodBadge.vue'
import { usePermissionEditor } from '../../composables/usePermissionEditor.js'
import { useDraftGuard } from '../../composables/useDraftGuard.js'
import { closeAnimatedDialog, showAnimatedDialog } from '../../services/dialogMotion.js'
const props = defineProps({ open: Boolean, permission: { type: Object, default: null } })
const emit = defineEmits(['close', 'saved'])
const { draft, pending, errors, discardOpen, canSave, dirty, close, discard, save } = usePermissionEditor(props, emit)
const { leaveOpen, resolveLeave } = useDraftGuard(dirty, pending)
const dialog = ref(null)
let opener
watch(() => props.open, async open => {
  if (open) { opener = document.activeElement; await nextTick(); if (props.open) showAnimatedDialog(dialog.value) }
  else await closeAnimatedDialog(dialog.value)
}, { immediate: true })
function closed() { (opener?.isConnected ? opener : document.querySelector('.permission-library .base-refresh-button'))?.focus({ preventScroll: true }) }
async function submit() {
  await save()
  if (Object.keys(errors.value).length) { await nextTick(); dialog.value?.querySelector('[aria-invalid="true"]')?.focus() }
}
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="app-dialog profile-dialog dialog-frame permission-editor"
      aria-labelledby="permission-editor-title"
      @cancel.prevent="close"
      @close="closed"
      @click="($event.target === dialog) && close()"
      @sheet-dismiss.prevent="close"
    >
      <form
        class="dialog-frame-layout"
        novalidate
        @submit.prevent="submit"
      >
        <header class="dialog-frame-header">
          <h2 id="permission-editor-title">
            ویرایش توضیح دسترسی
          </h2>
          <button
            type="button"
            class="dialog-frame-close"
            :disabled="pending"
            aria-label="بستن ویرایش توضیح دسترسی"
            @click="close"
          >
            <BaseIcon name="close-circle" />
          </button>
        </header>
        <div class="dialog-frame-body">
          <div class="permission-editor-summary">
            <div class="permission-editor-summary-top">
              <span class="management-eyebrow">مشخصات دسترسی</span><PermissionMethodBadge
                :method="permission?.method"
                :wildcard="permission?.name === '*'"
              />
            </div>
            <strong v-if="permission?.name === '*'">دسترسی کامل</strong><bdi
              v-else
              dir="ltr"
              class="permission-code"
            >{{ permission?.name }}</bdi>
            <div class="permission-editor-path">
              <bdi dir="ltr">{{ permission?.endpoint || (permission?.name === '*' ? 'تمام مسیرها' : 'مسیر تعیین نشده') }}</bdi><BaseCopyButton
                :value="permission?.name"
                label="نام دسترسی"
              />
            </div>
          </div>
          <BaseFormField
            v-slot="{ control }"
            label="توضیح دسترسی"
            :error="errors.description"
            hint="کاربرد این دسترسی را برای همکارانتان روشن بنویسید. با پاک کردن متن، توضیح حذف می‌شود."
          >
            <textarea
              v-bind="control"
              v-model="draft"
              :disabled="pending || !canSave"
              rows="5"
              maxlength="255"
              dir="auto"
              autofocus
              placeholder="این دسترسی چه کاری را ممکن می‌کند؟"
            />
          </BaseFormField>
          <p class="permission-character-count">
            <bdi>{{ new Intl.NumberFormat('fa-IR').format([...draft].length) }} / ۲۵۵</bdi> نویسه
          </p>
          <p
            v-if="!canSave"
            class="permission-editor-denied"
            role="alert"
          >
            مجوز ویرایش این دسترسی را ندارید.
          </p>
          <div class="permission-editor-actions">
            <BaseButton
              variant="secondary"
              :disabled="pending"
              @click="close"
            >
              انصراف
            </BaseButton><BaseButton
              type="submit"
              :disabled="pending || !canSave || !dirty"
              :aria-busy="pending"
            >
              <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : 'ذخیره توضیح' }}
            </BaseButton>
          </div>
        </div>
      </form>
    </dialog>
  </Teleport>
  <BaseConfirmDialog
    :open="discardOpen"
    title="تغییرات ذخیره نشده‌اند"
    description="با بستن این پنجره، تغییرات توضیح دسترسی از دست می‌رود."
    confirm-label="بستن بدون ذخیره"
    cancel-label="ادامه ویرایش"
    @confirm="discard"
    @cancel="discardOpen = false"
  />
  <BaseConfirmDialog
    :open="leaveOpen"
    title="ترک ویرایش دسترسی؟"
    description="توضیح دسترسی هنوز ذخیره نشده است."
    confirm-label="خروج بدون ذخیره"
    cancel-label="ادامه ویرایش"
    @confirm="resolveLeave(true)"
    @cancel="resolveLeave(false)"
  />
</template>
