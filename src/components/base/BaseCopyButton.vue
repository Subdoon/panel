<script>
// Keep repeated copies across fields to one clipboard notification.
let copyToastId = null
</script>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import BaseIcon from './BaseIcon.vue'
import { toast } from '../../services/toast.js'

const props = defineProps({ value: { type: [String, Number], default: null }, label: { type: String, required: true } })
const copying = ref(false), copied = ref(false)
const text = computed(() => String(props.value ?? ''))
let timer, disposed = false
watch(text, () => { clearTimeout(timer); copied.value = false })
onBeforeUnmount(() => { disposed = true; clearTimeout(timer) })
async function copy() {
  if (!text.value || copying.value) return
  const value = text.value
  copying.value = true
  try {
    await navigator.clipboard.writeText(value)
    if (!disposed && text.value === value) { copied.value = true; clearTimeout(timer); timer = setTimeout(() => { copied.value = false }, 2000) }
    toast.dismiss(copyToastId)
    copyToastId = toast.success('مقدار در کلیپ‌بورد کپی شد.', { duration: 1800 })
  } catch {
    toast.dismiss(copyToastId)
    copyToastId = toast.failed('کپی انجام نشد. دسترسی مرورگر به کلیپ‌بورد را بررسی کنید.')
  } finally { copying.value = false }
}
</script>

<template>
  <button
    type="button"
    class="base-copy-button"
    :class="{ 'is-copied': copied }"
    :aria-label="`کپی ${label}`"
    :title="copied ? 'کپی شد' : `کپی ${label}`"
    :disabled="copying || !text"
    :aria-busy="copying"
    @click="copy"
  >
    <BaseIcon :name="copied ? 'tick-circle' : 'copy'" />
  </button>
</template>

<style scoped>
.base-copy-button { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 34px; height: 34px; padding: 7px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--text-secondary); cursor: pointer; }
.base-copy-button:hover { color: var(--primary); background: var(--primary-light); border-color: color-mix(in srgb, var(--primary) 30%, var(--border)); }
.base-copy-button.is-copied { color: var(--commerce-success, var(--primary)); background: var(--success-bg); }
.base-copy-button:disabled { opacity: .5; cursor: default; }
.base-copy-button:focus-visible { outline: 2px solid var(--control-focus-border); outline-offset: 3px; }
.base-copy-button :deep(.iconsax-icon) { width: 16px; height: 16px; }
@media(max-width:640px) { .base-copy-button { width: 40px; height: 40px; } }
</style>
