<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import BaseCopyButton from '../base/BaseCopyButton.vue'

const props = defineProps({
  value: { type: [String, Number], default: null },
  label: { type: String, required: true },
  to: { type: [String, Object], default: null },
  truncate: { type: Boolean, default: true },
})

const fullValue = computed(() => String(props.value ?? ''))
const displayValue = computed(() => {
  const value = fullValue.value
  return props.truncate && value.length > 8 ? `${value.slice(0, 4)}...${value.slice(-4)}` : value
})
</script>

<template>
  <span class="copyable-identifier">
    <template v-if="fullValue">
      <RouterLink
        v-if="to"
        :to="to"
        :title="fullValue"
        class="copyable-identifier__link"
      ><bdi dir="ltr">{{ displayValue }}</bdi></RouterLink>
      <bdi
        v-else
        dir="ltr"
        :title="fullValue"
      >{{ displayValue }}</bdi>
      <BaseCopyButton
        class="copyable-identifier__button"
        :value="fullValue"
        :label="label"
      />
    </template>
    <span v-else>ثبت نشده</span>
  </span>
</template>

<style scoped>
.copyable-identifier { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; vertical-align: middle; white-space: nowrap; }
.copyable-identifier__link { color: var(--primary); font-weight: 700; }
.copyable-identifier__link:hover { text-decoration: underline; }
.copyable-identifier__button { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 32px; height: 32px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--primary); cursor: pointer; }
.copyable-identifier__button:hover { background: var(--workspace); }
.copyable-identifier__button:disabled { cursor: wait; opacity: .6; }
.copyable-identifier__button:focus-visible, .copyable-identifier__link:focus-visible { outline: 2px solid var(--control-focus-border); outline-offset: 2px; }
.copyable-identifier__button :deep(.iconsax-icon) { width: 17px; height: 17px; }
</style>
