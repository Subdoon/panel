<script setup>
import BaseIcon from '../base/BaseIcon.vue'
defineProps({ admin: { type: Object, default: null }, compact: Boolean })
</script>
<template>
  <div
    class="admin-identity"
    :class="{ 'admin-identity--compact': compact }"
  >
    <span
      class="admin-avatar"
      aria-hidden="true"
    >{{ admin?.name?.trim().slice(0, 1) || 'م' }}</span>
    <div><strong dir="auto">{{ admin?.name || 'مدیر جدید' }}</strong><span v-if="admin?.email"><bdi dir="ltr">{{ admin.email }}</bdi></span><span v-else>حساب تازه در تیم مدیریت</span></div>
    <span
      v-if="!compact && admin"
      class="admin-status"
      :class="{ 'is-inactive': !admin.is_active }"
    ><BaseIcon :name="admin.is_active ? 'tick-circle' : 'close-circle'" />{{ admin.is_active ? 'فعال' : 'غیرفعال' }}</span>
  </div>
</template>
