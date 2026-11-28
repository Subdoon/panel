<script setup>
import { computed, useId } from 'vue'
const props = defineProps({ label: { type: String, required: true }, error: { type: [String, Array], default: '' }, hint: { type: String, default: '' }, required: Boolean })
const id = useId()
const message = computed(() => Array.isArray(props.error) ? props.error.join(' ') : props.error)
const control = computed(() => ({ id, 'aria-required': props.required || undefined, 'aria-invalid': Boolean(message.value), 'aria-describedby': message.value || props.hint ? `${id}-description` : undefined }))
</script>

<template>
  <div class="admin-field">
    <label :for="id">{{ label }}<span
      v-if="required"
      aria-hidden="true"
    > *</span></label>
    <slot :control="control" />
    <small
      v-if="message || hint"
      :id="`${id}-description`"
      :class="{ 'field-error': message }"
      :role="message ? 'alert' : undefined"
    >{{ message || hint }}</small>
  </div>
</template>
