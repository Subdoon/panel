<script setup>
import BaseButton from '../base/BaseButton.vue'
import BaseSelect from '../base/BaseSelect.vue'
import { toPersianDigits as num } from '../../utils/digits.js'
defineProps({ meta: { type: Object, required: true }, loading: Boolean, pageSize: { type: Number, default: 20 } })
defineEmits(['page', 'size'])
</script>
<template>
  <footer class="blog-pagination">
    <label><span>تعداد در صفحه</span><BaseSelect
      :model-value="pageSize"
      :options="[12, 20, 40, 100].map(value => ({ value, label: num(value) }))"
      aria-label="تعداد در صفحه"
      :disabled="loading"
      @update:model-value="$emit('size', $event)"
    /></label>
    <span role="status">صفحهٔ {{ num(meta.current_page) }} از {{ num(meta.last_page) }} · {{ num(meta.total) }} مورد</span>
    <div>
      <BaseButton
        variant="secondary"
        :disabled="loading || meta.current_page <= 1"
        @click="$emit('page', meta.current_page - 1)"
      >
        قبلی
      </BaseButton><BaseButton
        variant="secondary"
        :disabled="loading || meta.current_page >= meta.last_page"
        @click="$emit('page', meta.current_page + 1)"
      >
        بعدی
      </BaseButton>
    </div>
  </footer>
</template>
