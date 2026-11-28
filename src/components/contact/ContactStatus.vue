<script setup>
import { computed } from 'vue'
import { contactStatuses } from '../../services/contactMessages.js'
const props = defineProps({ status: { type: String, required: true } })
const option = computed(() => contactStatuses.find(item => item.value === props.status))
</script>
<template>
  <span
    class="contact-status"
    :class="`contact-status--${status}`"
  >{{ option?.label }}</span>
</template>
