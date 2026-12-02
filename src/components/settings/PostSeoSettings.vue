<script setup>
import { computed, onMounted, onScopeDispose, ref, watch } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseCheckbox from '../base/BaseCheckbox.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseSelect from '../base/BaseSelect.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import { useAdminRegion } from '../../composables/useAdminRegion.js'
import { adminPermissions, currentAdminToken } from '../../services/adminSession.js'
import { postSeoPermissions, readPostSeoSettings, savePostSeoSettings } from '../../services/postSeo.js'
import { toast } from '../../services/toast.js'
import { canAccess } from '../../utils/permissions.js'

const emit = defineEmits(['dirty', 'busy'])
const canEdit = computed(() => canAccess(adminPermissions.value, postSeoPermissions.update))
const region = useAdminRegion(readPostSeoSettings, () => canAccess(adminPermissions.value, postSeoPermissions.read))
const { state } = region
const form = ref(null), baseline = ref(''), errors = ref({})
const pending = ref(false)
const keyInput = ref(''), removeKey = ref(false)
const dirty = computed(() => Boolean(form.value && (JSON.stringify(form.value) !== baseline.value || keyInput.value || removeKey.value)))
const options = [
  { value: 'low', label: 'کم' },
  { value: 'medium', label: 'متوسط' },
  { value: 'high', label: 'زیاد' },
]
let request

function accept(data) {
  const { enabled, model, reasoning_effort, batch_size, requests_per_run } = data
  state.data = data
  form.value = { enabled, model, reasoning_effort, batch_size, requests_per_run }
  baseline.value = JSON.stringify(form.value)
  keyInput.value = ''
  removeKey.value = false
  errors.value = {}
}

async function load() {
  const result = await region.load()
  if (result) accept(result.data)
}

async function save() {
  if (!canEdit.value || pending.value || !dirty.value) return
  const body = { ...form.value, batch_size: Number(form.value.batch_size), requests_per_run: Number(form.value.requests_per_run) }
  if (removeKey.value) body.api_key = null
  else if (keyInput.value.trim()) body.api_key = keyInput.value.trim()

  const current = new AbortController()
  request = current
  pending.value = true
  errors.value = {}
  try {
    const result = await savePostSeoSettings(body, current.signal)
    if (request !== current || current.signal.aborted) return
    accept(result.data)
    toast.success(result.message)
  } catch (error) {
    if (current.signal.aborted || error.code === 'session_ended') return
    if (error.status === 422) errors.value = error.errors || {}
    else toast.apiError(error)
  } finally {
    if (request === current) pending.value = false
  }
}

function setRemoveKey(value) {
  removeKey.value = value
  if (value) {
    keyInput.value = ''
    form.value.enabled = false
  }
}

onMounted(load)
watch([() => adminPermissions.value && currentAdminToken(), canEdit], () => {
  request?.abort()
  request = undefined
  pending.value = false
  form.value = null
  keyInput.value = ''
  removeKey.value = false
  load()
})
watch(dirty, value => emit('dirty', value), { immediate: true })
watch(pending, value => emit('busy', value))
onScopeDispose(() => { request?.abort(); keyInput.value = ''; emit('dirty', false); emit('busy', false) })
</script>

<template>
  <div class="settings-fields-section">
    <BaseSkeleton
      v-if="state.loading"
      style="height: 150px"
    />
    <BaseErrorState
      v-else-if="state.error"
      :message="state.error"
      retryable
      @retry="load"
    />
    <form
      v-else-if="form"
      class="admin-form-grid"
      @submit.prevent="save"
    >
      <div class="admin-form-wide">
        <BaseCheckbox
          v-model="form.enabled"
          :disabled="!canEdit || pending || removeKey"
        >
          تولید خودکار سئوی پست‌ها
        </BaseCheckbox>
        <p
          v-if="state.data.last_error"
          class="field-error"
          role="status"
        >
          {{ state.data.last_error }}
        </p>
      </div>
      <BaseFormField
        v-slot="{ control }"
        label="مدل OpenAI"
        :error="errors.model?.[0]"
      >
        <input
          v-bind="control"
          v-model="form.model"
          dir="ltr"
          maxlength="100"
          required
          :disabled="!canEdit || pending"
        />
      </BaseFormField>
      <BaseFormField
        label="سطح استدلال"
        :error="errors.reasoning_effort?.[0]"
      >
        <BaseSelect
          v-model="form.reasoning_effort"
          :options="options"
          aria-label="سطح استدلال"
          :disabled="!canEdit || pending"
        />
      </BaseFormField>
      <BaseFormField
        v-slot="{ control }"
        class="admin-form-wide"
        label="کلید API"
        :error="errors.api_key?.[0]"
        :hint="state.data.api_key_configured ? 'کلید ثبت شده است. برای نگه داشتن آن، کادر را خالی بگذارید.' : 'برای فعال‌کردن تولید، کلید را وارد کنید.'"
      >
        <input
          v-bind="control"
          v-model="keyInput"
          type="password"
          dir="ltr"
          autocomplete="new-password"
          maxlength="1000"
          :disabled="!canEdit || pending || removeKey"
        />
      </BaseFormField>
      <BaseCheckbox
        v-if="state.data.api_key_configured && canEdit"
        class="admin-form-wide"
        :model-value="removeKey"
        :disabled="pending"
        @update:model-value="setRemoveKey"
      >
        حذف کلید ذخیره‌شده و غیرفعال‌کردن تولید
      </BaseCheckbox>
      <BaseFormField
        v-slot="{ control }"
        label="پست در هر درخواست"
        :error="errors.batch_size?.[0]"
      >
        <input
          v-bind="control"
          v-model.number="form.batch_size"
          type="number"
          min="1"
          max="10"
          required
          :disabled="!canEdit || pending"
        />
      </BaseFormField>
      <BaseFormField
        v-slot="{ control }"
        label="درخواست در هر نوبت"
        :error="errors.requests_per_run?.[0]"
      >
        <input
          v-bind="control"
          v-model.number="form.requests_per_run"
          type="number"
          min="1"
          max="5"
          required
          :disabled="!canEdit || pending"
        />
      </BaseFormField>
      <div
        v-if="canEdit"
        class="admin-form-wide"
      >
        <BaseButton
          type="submit"
          :disabled="!dirty || pending"
          :aria-busy="pending"
        >
          {{ pending ? 'در حال ذخیره…' : 'ذخیره تنظیمات' }}
        </BaseButton>
      </div>
    </form>
  </div>
</template>
