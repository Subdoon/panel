<script setup>
import { computed } from 'vue'
import BaseEditorDialog from '../base/BaseEditorDialog.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseCheckbox from '../base/BaseCheckbox.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseConfirmDialog from '../base/BaseConfirmDialog.vue'

const props = defineProps({
  action: { type: Object, default: null }, errors: { type: Object, required: true },
  pending: Boolean, message: { type: String, default: '' }, dirty: Boolean,
})
const draft = defineModel({ type: Object, required: true })
defineEmits(['close', 'submit'])
const mode = computed(() => props.action?.mode)
const titles = { create: 'ثبت کلید جدید', edit: 'ویرایش کلید', rotate: 'تعویض کلید' }
</script>
<template>
  <BaseEditorDialog
    :open="Boolean(mode && mode !== 'remove')"
    :pending="pending"
    :title="titles[mode] || 'مدیریت کلید'"
    @close="$emit('close')"
  >
    <form
      v-if="mode && mode !== 'remove'"
      class="subsource-form"
      novalidate
      @submit.prevent="$emit('submit')"
    >
      <p v-if="mode === 'rotate'">
        کلید جدید را برای «{{ action.row.label }}» وارد کنید. کلید فعلی: <bdi dir="ltr">{{ action.row.masked_key }}</bdi>
      </p>
      <BaseFormField
        v-if="mode !== 'rotate'"
        v-slot="{ control }"
        label="نام کلید"
        :error="errors.label"
        required
      >
        <input
          v-bind="control"
          v-model="draft.label"
          maxlength="120"
          :disabled="pending"
        />
      </BaseFormField>
      <BaseFormField
        v-if="mode !== 'edit'"
        v-slot="{ control }"
        :label="mode === 'rotate' ? 'کلید جایگزین' : 'کلید API'"
        :error="errors.secret"
        required
      >
        <input
          v-bind="control"
          v-model="draft.secret"
          type="password"
          dir="ltr"
          autocomplete="new-password"
          spellcheck="false"
          maxlength="512"
          :disabled="pending"
        />
      </BaseFormField>
      <template v-if="mode !== 'rotate'">
        <BaseCheckbox
          v-model="draft.enabled"
          :disabled="pending"
        >
          استفاده از این کلید فعال باشد
        </BaseCheckbox>
        <small
          v-if="errors.enabled"
          class="subsource-error"
          role="alert"
        >{{ errors.enabled }}</small>
      </template>
      <p
        v-if="message"
        role="alert"
        class="subsource-error"
      >
        {{ message }}
      </p>
      <div class="admin-confirm-actions">
        <BaseButton
          variant="secondary"
          :disabled="pending"
          @click="$emit('close')"
        >
          انصراف
        </BaseButton>
        <BaseButton
          type="submit"
          :disabled="pending || (mode === 'edit' && !dirty)"
        >
          {{ pending ? 'در حال ذخیره…' : (mode === 'edit' ? 'ذخیرهٔ تغییرات' : titles[mode]) }}
        </BaseButton>
      </div>
    </form>
  </BaseEditorDialog>
  <BaseConfirmDialog
    :open="mode === 'remove'"
    :pending="pending"
    title="حذف کلید"
    :description="`کلید «${action?.row?.label ?? ''}» از سرویس حذف شود؟ سابقهٔ مصرف آن حفظ می‌شود.`"
    confirm-label="حذف کلید"
    danger
    @cancel="$emit('close')"
    @confirm="$emit('submit')"
  >
    <p
      v-if="message"
      role="alert"
      class="subsource-error"
    >
      {{ message }}
    </p>
  </BaseConfirmDialog>
</template>
