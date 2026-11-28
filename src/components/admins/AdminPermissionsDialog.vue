<script setup>
import { computed } from 'vue'
import AdminDialog from './AdminDialog.vue'
import AdminIdentity from './AdminIdentity.vue'
import BaseButton from '../base/BaseButton.vue'
import BaseCheckbox from '../base/BaseCheckbox.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseListingSearch from '../base/BaseListingSearch.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import { useAdminPermissions } from '../../composables/useAdminPermissions.js'
import { toPersianDigits } from '../../utils/digits.js'
const props = defineProps({ open: Boolean, kind: { type: String, default: 'permissions' }, admin: { type: Object, default: null } })
const emit = defineEmits(['close', 'saved'])
const { state, selected, search, pending, errors, editable, dirty, visible, load, selectVisible, save } = useAdminPermissions(props, emit)
const roles = computed(() => props.kind === 'roles')
const noun = computed(() => roles.value ? 'نقش‌ها' : 'مجوزهای مستقیم')
const checkedCount = computed(() => visible.value.filter(row => selected.value.includes(String(row.id))).length)
</script>
<template>
  <AdminDialog
    v-slot="{ close }"
    :open="open"
    :title="roles ? 'نقش‌های مدیر' : 'مجوزهای مستقیم مدیر'"
    :pending="pending"
    :dirty="dirty"
    @close="emit('close')"
  >
    <AdminIdentity :admin="admin" />
    <p class="admins-help">
      {{ roles ? 'مجوزهای هر نقش به دسترسی‌های مؤثر مدیر اضافه می‌شوند.' : 'این فهرست مجوزهایی را نشان می‌دهد که مستقیماً به مدیر داده شده‌اند.' }}
    </p>
    <div
      v-if="state.loading"
      class="admins-permission-loading"
      role="status"
      aria-label="دریافت همهٔ دسترسی‌ها"
    >
      <BaseSkeleton
        v-for="i in 5"
        :key="i"
        style="height: 66px; width: 100%"
      />
    </div>
    <BaseErrorState
      v-else-if="state.error"
      :message="state.error"
      :retryable="state.status !== 403"
      @retry="load"
    />
    <template v-else-if="state.data">
      <BaseListingSearch
        :model-value="search"
        :label="roles ? 'جست‌وجو در نقش‌ها' : 'جست‌وجو در مجوزها'"
        :maxlength="255"
        :disabled="pending"
        @search="search = $event"
      />
      <div class="admins-permission-summary">
        <BaseCheckbox
          v-if="editable && visible.length"
          :model-value="checkedCount === visible.length"
          :indeterminate="checkedCount > 0 && checkedCount < visible.length"
          :disabled="pending"
          @update:model-value="selectVisible"
        >
          انتخاب موارد نمایان
        </BaseCheckbox><span>{{ toPersianDigits(selected.length) }} مورد انتخاب‌شده</span>
      </div>
      <BaseEmptyState
        v-if="!visible.length"
        compact
        icon="shield-tick"
        :title="search ? 'موردی مطابق جست‌وجو پیدا نشد' : 'موردی ثبت نشده است'"
        description="دسترسی‌های موجود در این بخش نمایش داده می‌شوند."
      />
      <div
        v-else
        class="admins-permissions-list"
      >
        <div
          v-for="permission in visible"
          :key="permission.id"
          class="admins-permission-row"
        >
          <BaseCheckbox
            v-if="editable"
            v-model="selected"
            :value="String(permission.id)"
            :disabled="pending"
            :aria-label="permission.description || permission.name"
          >
            <span class="admins-permission-copy"><strong dir="auto">{{ roles ? permission.name : permission.description || (permission.name === '*' ? 'دسترسی کامل' : 'دسترسی بدون توضیح') }}</strong><code
              v-if="!roles"
              dir="ltr"
            >{{ permission.method && permission.endpoint ? `${permission.method} ${permission.endpoint}` : permission.name }}</code></span>
          </BaseCheckbox>
          <div
            v-else
            class="admins-permission-copy"
          >
            <strong dir="auto">{{ roles ? permission.name : permission.description || (permission.name === '*' ? 'دسترسی کامل' : 'دسترسی بدون توضیح') }}</strong><code
              v-if="!roles"
              dir="ltr"
            >{{ permission.method && permission.endpoint ? `${permission.method} ${permission.endpoint}` : permission.name }}</code>
          </div>
        </div>
      </div>
      <div
        v-if="Object.keys(errors).length"
        class="admins-inline-error"
        role="alert"
      >
        <p
          v-for="(error, key) in errors"
          :key="key"
        >
          {{ Array.isArray(error) ? error.join(' ') : error }}
        </p>
      </div>
    </template>
    <footer class="admins-form-footer">
      <span>{{ dirty ? 'دسترسی‌ها تغییر کرده‌اند' : noun }}</span><div>
        <BaseButton
          variant="secondary"
          :disabled="pending"
          @click="close"
        >
          {{ editable ? 'انصراف' : 'بستن' }}
        </BaseButton><BaseButton
          v-if="editable"
          :disabled="pending || state.loading || !state.data || Boolean(state.error) || !dirty"
          @click="save"
        >
          {{ pending ? 'در حال ذخیره…' : 'ذخیره تغییرات' }}
        </BaseButton>
      </div>
    </footer>
  </AdminDialog>
</template>
