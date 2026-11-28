<script setup>
import { computed, ref, watch } from 'vue'
import BaseConfirmDialog from '../base/BaseConfirmDialog.vue'
import { commentStatusLabel } from '../../utils/comments.js'
const props = defineProps({ target: { type: Object, default: null }, pending: Boolean })
const shown = ref(null)
watch(() => props.target, value => { if (value) shown.value = value }, { immediate: true })
const emit = defineEmits(['cancel', 'confirm'])
const description = computed(() => {
  if (!shown.value) return ''
  const { item, action } = shown.value
  if (action === 'delete') {
    return `دیدگاه شماره ${item.id} و همهٔ پاسخ‌های تو‌در‌توی آن برای همیشه حذف می‌شوند. تعداد پاسخ‌های مستقیم این دیدگاه ${item.child_count.toLocaleString('fa-IR')} است.`
  }
  if (action === 'pending') return 'این دیدگاه به صف بررسی برمی‌گردد و تا زمان تأیید برای کاربران نمایش داده نمی‌شود.'
  const visibility = action === 'approved' ? 'این دیدگاه برای کاربران نمایش داده می‌شود.' : 'این دیدگاه در سایت نمایش داده نمی‌شود.'
  return item.user_id !== null ? `${visibility} اعلان تغییر وضعیت برای نویسنده در صف ارسال ایمیل قرار می‌گیرد.` : visibility
})
</script>
<template>
  <BaseConfirmDialog
    :open="Boolean(target)"
    :pending="pending"
    :danger="shown?.action === 'delete' || shown?.action === 'rejected'"
    :title="shown?.action === 'delete' ? 'حذف دیدگاه و پاسخ‌ها' : `تغییر وضعیت به ${commentStatusLabel(shown?.action)}`"
    :description="description"
    :confirm-label="shown?.action === 'delete' ? 'حذف دائمی' : 'تغییر وضعیت'"
    @cancel="emit('cancel')"
    @confirm="emit('confirm')"
  >
    <p
      v-if="target?.error"
      class="comment-form-errors"
      role="alert"
    >
      {{ target.error }}
    </p>
  </BaseConfirmDialog>
</template>
