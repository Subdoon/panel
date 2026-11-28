<script setup>
import { computed } from 'vue'
import BaseIcon from '../base/BaseIcon.vue'
import { paginationItems } from '../../utils/pagination.js'
import { toPersianDigits } from '../../utils/digits.js'
const props = defineProps({ meta: { type: Object, required: true }, disabled: Boolean, label: { type: String, default: 'صفحه‌بندی' } })
const emit = defineEmits(['page'])
const items = computed(() => paginationItems(props.meta.current_page, props.meta.last_page))
</script>
<template>
  <footer class="posts-pagination admins-pagination">
    <span>{{ toPersianDigits(meta.from || 0) }} تا {{ toPersianDigits(meta.to || 0) }} از {{ toPersianDigits(meta.total) }} مورد</span><nav :aria-label="label">
      <button
        type="button"
        aria-label="صفحه قبل"
        :disabled="disabled || meta.current_page <= 1"
        @click="emit('page', meta.current_page - 1)"
      >
        <BaseIcon name="arrow-right-01" />
      </button><template
        v-for="item in items"
        :key="item"
      >
        <button
          v-if="typeof item === 'number'"
          type="button"
          :disabled="disabled"
          :aria-label="`صفحه ${toPersianDigits(item)}`"
          :aria-current="item === meta.current_page ? 'page' : undefined"
          @click="emit('page', item)"
        >
          {{ toPersianDigits(item) }}
        </button><span
          v-else
          aria-hidden="true"
        >…</span>
      </template><button
        type="button"
        aria-label="صفحه بعد"
        :disabled="disabled || meta.current_page >= meta.last_page"
        @click="emit('page', meta.current_page + 1)"
      >
        <BaseIcon name="arrow-left-01" />
      </button>
    </nav>
  </footer>
</template>
