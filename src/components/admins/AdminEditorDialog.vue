<script setup>
import { computed, nextTick, ref } from 'vue'
import AdminDialog from './AdminDialog.vue'
import AdminIdentity from './AdminIdentity.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseCheckbox from '../base/BaseCheckbox.vue'
import BaseFormField from '../base/BaseFormField.vue'
import { useAdminEditor } from '../../composables/useAdminEditor.js'
const props = defineProps({ open: Boolean, admin: { type: Object, default: null }, mode: { type: String, default: 'create' } })
const emit = defineEmits(['close', 'saved'])
const { draft, dirty, errors, pending, allowed, save } = useAdminEditor(props, emit)
const title = computed(() => ({ create: 'افزودن مدیر', edit: 'ویرایش اطلاعات مدیر', password: 'تغییر رمز عبور' }[props.mode]))
const form = ref(null)
async function submit() { await save(); await nextTick(); form.value?.querySelector('[aria-invalid="true"]')?.focus() }
</script>
<template>
  <AdminDialog
    v-slot="{ close }"
    :open="open"
    :title="title"
    :pending="pending"
    :dirty="dirty"
    @close="emit('close')"
  >
    <AdminIdentity :admin="admin" />
    <p class="admins-help">
      {{ mode === 'create' ? 'اطلاعات ورود را ثبت کنید؛ دسترسی‌های مدیر پس از ایجاد حساب قابل تنظیم است.' : mode === 'password' ? 'تغییر رمز عبور، نشست‌های فعال این مدیر را پایان می‌دهد.' : 'نام و ایمیل ورود مدیر را به‌روز کنید.' }}
    </p>
    <form
      ref="form"
      novalidate
      @submit.prevent="submit"
    >
      <fieldset
        class="admin-form-grid admins-fields"
        :disabled="pending || !allowed"
      >
        <template v-if="mode !== 'password'">
          <BaseFormField
            v-slot="{ control }"
            label="نام مدیر"
            required
            :error="errors.name"
          >
            <input
              v-bind="control"
              v-model="draft.name"
              dir="auto"
              maxlength="255"
              autocomplete="name"
            />
          </BaseFormField>
          <BaseFormField
            v-slot="{ control }"
            label="ایمیل ورود"
            required
            :error="errors.email"
          >
            <input
              v-bind="control"
              v-model="draft.email"
              type="email"
              dir="ltr"
              maxlength="255"
              autocomplete="off"
            />
          </BaseFormField>
        </template>
        <template v-if="mode !== 'edit'">
          <BaseFormField
            v-slot="{ control }"
            :label="mode === 'create' ? 'رمز عبور' : 'رمز عبور جدید'"
            required
            :error="errors.password"
            hint="حداقل ۸ نویسه"
          >
            <input
              v-bind="control"
              v-model="draft.password"
              type="password"
              dir="ltr"
              autocomplete="new-password"
            />
          </BaseFormField>
          <BaseFormField
            v-slot="{ control }"
            label="تکرار رمز عبور"
            required
            :error="errors.password_confirmation"
          >
            <input
              v-bind="control"
              v-model="draft.password_confirmation"
              type="password"
              dir="ltr"
              autocomplete="new-password"
            />
          </BaseFormField>
        </template>
        <BaseCheckbox
          v-if="mode === 'create'"
          v-model="draft.is_active"
          :disabled="pending || !allowed"
          class="admin-form-wide"
        >
          حساب مدیر پس از ایجاد فعال باشد
        </BaseCheckbox>
        <p
          v-if="errors.is_active"
          class="field-error admin-form-wide"
          role="alert"
        >
          {{ errors.is_active }}
        </p>
      </fieldset>
      <footer class="admins-form-footer">
        <span>{{ dirty ? 'تغییرات ذخیره‌نشده' : 'اطلاعات حساب' }}</span><div>
          <BaseButton
            variant="secondary"
            :disabled="pending"
            @click="close"
          >
            انصراف
          </BaseButton><BaseButton
            type="submit"
            :disabled="pending || !allowed || (mode === 'edit' && !dirty)"
          >
            <BaseIcon name="tick-circle" />{{ pending ? 'در حال ذخیره…' : mode === 'create' ? 'ایجاد مدیر' : 'ذخیره تغییرات' }}
          </BaseButton>
        </div>
      </footer>
    </form>
  </AdminDialog>
</template>
