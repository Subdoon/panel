<script setup>
import { permissionMethodTone } from '../../utils/permissionDirectory.js'
defineProps({ method: { type: String, default: null }, wildcard: Boolean })
</script>

<template>
  <span
    class="permission-method"
    :class="`permission-method--${wildcard ? 'all' : permissionMethodTone(method)}`"
  >
    <bdi dir="ltr">{{ wildcard ? 'همه عملیات' : method || 'تعیین نشده' }}</bdi>
  </span>
</template>
