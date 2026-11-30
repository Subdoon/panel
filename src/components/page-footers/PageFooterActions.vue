<script setup>
import { RouterLink } from 'vue-router'
import BaseIcon from '../base/BaseIcon.vue'
defineProps({ item: { type: Object, required: true }, query: { type: Object, default: () => ({}) }, show: Boolean, update: Boolean, remove: Boolean, disabled: Boolean })
defineEmits(['delete'])
</script>
<template>
  <div class="footer-row-actions">
    <RouterLink
      v-if="show"
      :to="{ name: 'page-footer-edit', params: { pageFooterId: String(item.id) }, query }"
      class="footer-action"
      :aria-label="`${update ? 'ویرایش' : 'مشاهده'} پاورقی ${item.title}`"
    >
      <BaseIcon :name="update ? 'edit' : 'eye'" />{{ update ? 'ویرایش' : 'مشاهده' }}
    </RouterLink>
    <button
      v-if="remove"
      class="management-icon-button is-danger"
      type="button"
      :disabled="disabled"
      :aria-label="`حذف پاورقی ${item.title}`"
      @click="$emit('delete', item)"
    >
      <BaseIcon name="trash" />
    </button>
    <span
      v-if="!show && !remove"
      class="footer-muted"
    >—</span>
  </div>
</template>
