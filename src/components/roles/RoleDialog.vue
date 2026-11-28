<script setup>
import { computed, nextTick, onScopeDispose, ref, useId, watch } from 'vue'
import AdminDialog from '../admins/AdminDialog.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseCheckbox from '../base/BaseCheckbox.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseListingSearch from '../base/BaseListingSearch.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import { useAdminRegion } from '../../composables/useAdminRegion.js'
import { canManageRole } from '../../composables/useRoles.js'
import { adminProfile } from '../../services/adminSession.js'
import { loadAssignments, saveRole } from '../../services/admins.js'
import { toast } from '../../services/toast.js'
import { toPersianDigits } from '../../utils/digits.js'

const props = defineProps({ open: Boolean, mode: { type: String, required: true }, role: { type: Object, default: null } })
const emit = defineEmits(['close', 'saved'])
const formId = useId()
const nameInput = ref(null)
const name = ref(''), selected = ref([]), search = ref('')
const errors = ref({}), pending = ref(false)
const assigned = computed(() => props.role?.permissions ?? [])
const viewing = computed(() => props.mode === 'view')
const editable = computed(() => !viewing.value && canManageRole(props.role ? 'update' : 'create', props.role))
const title = computed(() => viewing.value ? `مجوزهای نقش «${props.role?.name}»` : props.role ? 'ویرایش نقش' : 'افزودن نقش')
const held = computed(() => adminProfile.value?.effective_permissions ?? [])
const needsCatalog = computed(() => props.open && editable.value && held.value.some(grant => grant.name === '*'))
const catalog = useAdminRegion(signal => loadAssignments('permissions', { signal }), () => needsCatalog.value)
watch(needsCatalog, enabled => { if (enabled) catalog.load() }, { immediate: true })
const choices = computed(() => {
  if (viewing.value) return assigned.value
  const available = needsCatalog.value ? catalog.state.data ?? [] : held.value
  const byId = new Map([...assigned.value, ...available].map(grant => [String(grant.id), grant]))
  return [...byId.values()]
})
const visible = computed(() => choices.value.filter(grant => [grant.name, grant.description, grant.method, grant.endpoint]
  .some(value => value?.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()))))
const dirty = computed(() => {
  if (!props.open || viewing.value) return false
  const ids = new Set(selected.value)
  return name.value !== (props.role?.name ?? '') || ids.size !== assigned.value.length || assigned.value.some(grant => !ids.has(String(grant.id)))
})
const ready = computed(() => editable.value && (!needsCatalog.value || Boolean(catalog.state.data)))
const grantErrors = computed(() => Object.entries(errors.value).filter(([key]) => key !== 'name').flatMap(([, messages]) => messages))
const checkedCount = computed(() => {
  const ids = new Set(selected.value)
  return visible.value.filter(grant => ids.has(String(grant.id))).length
})
function selectVisible(checked) {
  const ids = new Set(visible.value.map(grant => String(grant.id)))
  selected.value = checked ? [...new Set([...selected.value, ...ids])] : selected.value.filter(id => !ids.has(id))
}
watch([() => props.open, () => props.role, () => props.mode], () => {
  if (!props.open) return
  name.value = props.role?.name ?? ''
  selected.value = assigned.value.map(grant => String(grant.id))
  errors.value = {}
  search.value = ''
}, { immediate: true })
let disposed = false
onScopeDispose(() => { disposed = true })
async function submit() {
  if (!props.open || !ready.value || pending.value || !dirty.value) return
  errors.value = {}
  const trimmed = name.value.trim()
  if (!trimmed || [...trimmed].length > 255) {
    errors.value = { name: 'نام نقش را با حداکثر ۲۵۵ نویسه وارد کنید.' }
    nameInput.value?.focus()
    return
  }
  if (!needsCatalog.value) {
    const allowed = new Set(held.value.map(grant => String(grant.id)))
    if (selected.value.some(id => !allowed.has(id))) {
      errors.value = { permission_ids: 'مجوزهای قابل واگذاری تغییر کرده‌اند. فرم را دوباره باز کنید.' }
      return
    }
  }
  pending.value = true
  try {
    const existing = Boolean(props.role)
    await saveRole(props.role?.id ?? null, { name: trimmed, permission_ids: selected.value })
    if (disposed) return
    toast.success(existing ? 'تغییرات نقش ذخیره شد.' : 'نقش ایجاد شد.')
    emit('close')
    emit('saved', existing)
  } catch (error) {
    if (disposed) return
    if (error.status === 422 && Object.keys(error.errors ?? {}).length) {
      errors.value = error.errors
      await nextTick()
      if (errors.value.name) nameInput.value?.focus()
    } else toast.apiError(error)
  } finally { pending.value = false }
}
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
    <form
      v-if="!viewing"
      :id="formId"
      class="admins-fields"
      novalidate
      @submit.prevent="submit"
    >
      <BaseFormField
        v-slot="{ control }"
        label="نام نقش"
        :error="errors.name"
        required
      >
        <input
          ref="nameInput"
          v-bind="control"
          v-model="name"
          dir="auto"
          maxlength="255"
          autocomplete="off"
          :disabled="pending || !editable"
        />
      </BaseFormField>
    </form>
    <BaseErrorState
      v-if="!viewing && !editable"
      message="مجوز تغییر این نقش را ندارید."
      :retryable="false"
    />
    <div
      v-else-if="needsCatalog && catalog.state.loading"
      class="admins-permission-loading"
      role="status"
      aria-label="دریافت مجوزها"
    >
      <BaseSkeleton
        v-for="i in 5"
        :key="i"
        style="height: 54px"
      />
    </div>
    <BaseErrorState
      v-else-if="needsCatalog && catalog.state.error"
      :message="catalog.state.error"
      :retryable="catalog.state.status !== 403"
      @retry="catalog.load"
    />
    <template v-else>
      <BaseListingSearch
        :model-value="search"
        label="جست‌وجو در مجوزها"
        :disabled="pending"
        @search="search = $event"
      />
      <div class="admins-permission-summary">
        <BaseCheckbox
          v-if="!viewing && visible.length"
          :model-value="checkedCount === visible.length"
          :indeterminate="checkedCount > 0 && checkedCount < visible.length"
          :disabled="pending"
          @update:model-value="selectVisible"
        >
          انتخاب موارد نمایان
        </BaseCheckbox>
        <span>{{ toPersianDigits(selected.length) }} مجوز {{ viewing ? 'در این نقش' : 'انتخاب‌شده' }}</span>
      </div>
      <div
        v-if="grantErrors.length"
        class="admins-inline-error"
        role="alert"
      >
        {{ grantErrors.join(' ') }}
      </div>
      <BaseEmptyState
        v-if="!visible.length"
        compact
        icon="shield-tick"
        :filtered="Boolean(search)"
        :title="search ? 'مجوزی مطابق جست‌وجو پیدا نشد' : 'مجوزی در این فهرست نیست'"
        :description="search ? 'نام، مسیر یا توضیح دیگری را جست‌وجو کنید.' : viewing ? 'این نقش هیچ مجوزی به مدیر نمی‌دهد.' : 'می‌توانید نقش را بدون مجوز ذخیره کنید.'"
      />
      <div
        v-else
        class="admins-permissions-list"
        role="region"
        aria-label="فهرست مجوزها"
        tabindex="0"
      >
        <div
          v-for="grant in visible"
          :key="grant.id"
          class="admins-permission-row"
        >
          <component
            :is="viewing ? 'div' : BaseCheckbox"
            :class="{ 'admins-permission-copy': viewing }"
            v-bind="viewing ? {} : { modelValue: selected, value: String(grant.id), disabled: pending }"
            @update:model-value="selected = $event"
          >
            <span class="admins-permission-copy">
              <strong dir="auto">{{ grant.description || (grant.name === '*' ? 'دسترسی کامل' : 'مجوز بدون توضیح') }}</strong>
              <code dir="ltr">{{ grant.method && grant.endpoint ? `${grant.method} ${grant.endpoint}` : grant.name }}</code>
            </span>
          </component>
        </div>
      </div>
    </template>
    <footer class="admins-form-footer">
      <span>{{ dirty ? 'تغییرات ذخیره نشده‌اند' : '' }}</span>
      <div>
        <BaseButton
          variant="secondary"
          :disabled="pending"
          @click="close"
        >
          {{ viewing ? 'بستن' : 'انصراف' }}
        </BaseButton>
        <BaseButton
          v-if="!viewing"
          type="submit"
          :form="formId"
          :disabled="pending || !ready || !dirty"
        >
          {{ pending ? 'در حال ذخیره…' : 'ذخیره نقش' }}
        </BaseButton>
      </div>
    </footer>
  </AdminDialog>
</template>

<style scoped>
.admins-permissions-list { max-block-size: min(42dvh, 440px); overflow-y: auto; overscroll-behavior: contain; }
</style>
