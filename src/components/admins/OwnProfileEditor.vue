<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseDraftDialog from '../base/BaseDraftDialog.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseIcon from '../base/BaseIcon.vue'
import { adminProfile, changeOwnAdminPassword, saveOwnAdminName } from '../../services/adminSession.js'
import { toast } from '../../services/toast.js'

const props = defineProps({ mode: { type: String, required: true }, allowed: Boolean })
const emit = defineEmits(['close'])
const form = ref(null)
const editingName = computed(() => props.mode === 'name')
const name = ref(''), initialName = ref('')
const blankPasswords = () => ({ current_password: '', password: '', password_confirmation: '' })
const passwords = ref(blankPasswords())
const passwordFields = [
  { key: 'current_password', label: 'رمز عبور فعلی', autocomplete: 'current-password' },
  { key: 'password', label: 'رمز عبور تازه', autocomplete: 'new-password' },
  { key: 'password_confirmation', label: 'تکرار رمز عبور تازه', autocomplete: 'new-password' },
]
const pending = ref(false), errors = ref({}), failure = ref('')
const dirty = computed(() => editingName.value ? name.value !== initialName.value : Object.values(passwords.value).some(Boolean))
watch(() => props.mode, mode => {
  initialName.value = adminProfile.value?.name ?? ''
  name.value = initialName.value
  passwords.value = blankPasswords()
  errors.value = {}
  failure.value = ''
  if (mode) nextTick(() => {
    const input = form.value?.querySelector('input')
    input?.focus()
    if (editingName.value) input?.select()
  })
})
async function save() {
  if (!props.mode || !props.allowed || pending.value) return
  const fields = {}
  const trimmed = name.value.trim()
  if (editingName.value) {
    if (!trimmed || [...trimmed].length > 255) fields.name = 'نام مدیر را با حداکثر ۲۵۵ نویسه وارد کنید.'
    else if (trimmed === initialName.value) { emit('close'); return }
  } else {
    const { current_password, password, password_confirmation } = passwords.value
    if (!current_password) fields.current_password = 'رمز عبور فعلی را وارد کنید.'
    if ([...password].length < 8) fields.password = 'رمز تازه باید حداقل ۸ نویسه داشته باشد.'
    if (!password_confirmation || password !== password_confirmation) fields.password_confirmation = 'تکرار رمز با رمز تازه یکسان نیست.'
  }
  errors.value = fields
  failure.value = ''
  if (!Object.keys(fields).length) {
    pending.value = true
    try {
      if (editingName.value) {
        await saveOwnAdminName(trimmed)
        toast.success('نام مدیر ذخیره شد.')
      } else {
        await changeOwnAdminPassword(passwords.value)
        toast.success('رمز عبور تغییر کرد. با رمز تازه وارد شوید.')
      }
      emit('close')
    } catch (error) {
      if (error.status === 422 && Object.keys(error.errors ?? {}).length) errors.value = error.errors
      else failure.value = error.message
    } finally { pending.value = false }
  }
  await nextTick()
  form.value?.querySelector('[aria-invalid="true"]')?.focus()
}
</script>

<template>
  <BaseDraftDialog
    :open="Boolean(mode)"
    :title="editingName ? 'ویرایش نام مدیر' : 'تغییر رمز عبور'"
    :dirty="dirty"
    :pending="pending"
    dialog-class="own-profile-dialog"
    @close="emit('close')"
  >
    <template #icon>
      <span
        class="profile-dialog-icon"
        aria-hidden="true"
      ><BaseIcon :name="editingName ? 'user' : 'lock'" /></span>
    </template>
    <form
      v-if="mode"
      id="own-profile-form"
      ref="form"
      novalidate
      @submit.prevent="save"
    >
      <template v-if="editingName">
        <div class="dialog-frame-description">
          <p>نام تازه در پروفایل و نوار کناری نمایش داده می‌شود.</p>
        </div>
        <BaseFormField
          v-slot="{ control }"
          class="profile-form-field"
          label="نام مدیر"
          :error="errors.name"
          required
        >
          <input
            v-bind="control"
            v-model="name"
            dir="auto"
            autocomplete="name"
            maxlength="255"
            autofocus
            :disabled="pending || !allowed"
            @input="delete errors.name"
          />
        </BaseFormField>
      </template>
      <template v-else>
        <div class="dialog-frame-description">
          <p>رمز تازه باید حداقل ۸ نویسه داشته باشد.</p>
        </div>
        <p class="profile-security-note">
          <BaseIcon name="info-circle" />پس از تغییر رمز، همهٔ نشست‌های این حساب پایان می‌یابند و باید دوباره وارد شوید.
        </p>
        <BaseFormField
          v-for="field in passwordFields"
          :key="field.key"
          v-slot="{ control }"
          class="profile-form-field"
          :label="field.label"
          :error="errors[field.key]"
          required
        >
          <input
            v-bind="control"
            v-model="passwords[field.key]"
            type="password"
            dir="ltr"
            :autocomplete="field.autocomplete"
            :autofocus="field.key === 'current_password'"
            :disabled="pending || !allowed"
            @input="delete errors[field.key]"
          />
        </BaseFormField>
      </template>
      <p
        v-if="failure || !allowed"
        class="profile-form-error"
        role="alert"
      >
        {{ failure || 'مجوز انجام این عملیات را ندارید.' }}
      </p>
    </form>
    <template #footer="{ close }">
      <div class="profile-editor-actions">
        <BaseButton
          variant="secondary"
          :disabled="pending"
          @click="close"
        >
          انصراف
        </BaseButton>
        <BaseButton
          type="submit"
          form="own-profile-form"
          :disabled="pending || !allowed"
        >
          <span
            v-if="pending"
            class="auth-spinner"
            aria-hidden="true"
          />{{ pending ? 'در حال ذخیره…' : editingName ? 'ذخیره نام' : 'تغییر رمز عبور' }}
        </BaseButton>
      </div>
    </template>
  </BaseDraftDialog>
</template>

<style scoped>
:global(.own-profile-dialog) { inline-size: min(520px, calc(100vw - 32px)); }
.profile-editor-actions { display: flex; justify-content: end; gap: 9px; width: 100%; }
.profile-form-field :deep(.field-error) { color: var(--danger); }
@media (max-width: 640px) {
  :global(.own-profile-dialog) { inline-size: 100%; }
  .profile-editor-actions > button { flex: 1; }
}
</style>
