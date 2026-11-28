<script setup>
import { computed } from 'vue'
const props = defineProps({ html: { type: String, default: '' }, modelValue: { type: [Object, Array], default: () => ({}) }, disabled: Boolean })
const emit = defineEmits(['update:modelValue'])
const headings = computed(() => {
  const template = document.createElement('template'); template.innerHTML = props.html
  return [...template.content.querySelectorAll('h2[id], h3[id]')].filter(node => /^section-[\w-]+$/.test(node.id)).map(node => ({ id: node.id, title: node.textContent, level: node.tagName === 'H2' ? 2 : 3 }))
})
function change(id, key, value) { emit('update:modelValue', { ...props.modelValue, [id]: { ...props.modelValue[id], [key]: value } }) }
</script>
<template>
  <details class="blog-panel blog-toc-editor">
    <summary>فهرست سرفصل‌ها</summary><p class="blog-muted">
      فهرست از تیترهای اصلی و زیرتیترهای متن ساخته می‌شود. می‌توانید عنوان نمایشی را تغییر دهید یا سرفصلی را از فهرست پنهان کنید.
    </p><p
      v-if="!headings.length"
      class="blog-muted"
    >
      برای ساخت فهرست، در متن تیتر اصلی یا زیرتیتر اضافه کنید.
    </p><div
      v-for="heading in headings"
      :key="heading.id"
      class="blog-toc-row"
    >
      <label class="blog-field"><span>{{ heading.title }}</span><input
        :value="modelValue[heading.id]?.title ?? heading.title"
        :disabled="disabled"
        maxlength="255"
        :aria-label="`عنوان نمایشی ${heading.title}`"
        @input="change(heading.id, 'title', $event.target.value)"
      /></label><label class="blog-checkbox"><input
        :checked="modelValue[heading.id]?.hidden || false"
        type="checkbox"
        :disabled="disabled"
        @change="change(heading.id, 'hidden', $event.target.checked)"
      />پنهان از فهرست</label>
    </div>
  </details>
</template>
