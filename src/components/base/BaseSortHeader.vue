<script setup>
import { computed } from 'vue'
const props = defineProps({ field: { type: String, required: true }, label: { type: String, required: true }, sort: { type: Object, required: true }, disabled: Boolean })
const emit = defineEmits(['sort'])
const selected = computed(() => props.sort.sort_by === props.field)
const ascending = computed(() => selected.value && props.sort.sort_direction === 'asc')
</script>

<template>
  <th
    scope="col"
    :aria-sort="selected ? (ascending ? 'ascending' : 'descending') : 'none'"
  >
    <button
      type="button"
      class="listing-sort-button"
      :data-listing-sort="field"
      :disabled="disabled"
      :aria-label="`${label}؛ مرتب‌سازی ${ascending ? 'نزولی' : 'صعودی'}`"
      @click="emit('sort', field, $event)"
    >
      {{ label }}<span aria-hidden="true">{{ selected ? (ascending ? '↑' : '↓') : '↕' }}</span>
    </button>
  </th>
</template>

<style scoped>
.listing-sort-button { display: inline-flex; align-items: center; gap: 8px; min-height: 38px; padding: 4px 0; border: 0; color: inherit; background: transparent; font: inherit; cursor: pointer; text-align: start; }
.listing-sort-button:focus-visible { outline: 2px solid var(--control-focus-border); outline-offset: 4px; border-radius: 4px; }
th[aria-sort="ascending"], th[aria-sort="descending"] { color: var(--primary); }
.listing-sort-button:disabled { cursor: wait; opacity: .6; }
</style>
