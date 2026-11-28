<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import BaseIcon from './BaseIcon.vue'
import { normalizeDigits } from '../../utils/digits.js'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  id: { type: String, default: '' },
  modelValue: { type: [String, Number, Boolean], default: '' },
  options: { type: Array, required: true },
  placeholder: { type: String, default: 'انتخاب کنید' },
  ariaLabel: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  restoreFocusOnSelect: { type: Boolean, default: true },
  searchable: Boolean,
  remote: Boolean,
  loading: Boolean,
  error: { type: String, default: '' },
  hasMore: Boolean,
  selectedLabel: { type: String, default: '' },
  searchLabel: { type: String, default: 'جست‌وجوی گزینه‌ها' },
  searchPlaceholder: { type: String, default: 'جست‌وجو…' },
  searchQuery: { type: String, default: undefined },
  emptyText: { type: String, default: 'گزینه‌ای پیدا نشد.' },
})
const emit = defineEmits(['update:modelValue', 'update:searchQuery', 'change', 'search', 'search-submit', 'open', 'load-more', 'retry'])
const generatedId = useId(), root = ref(null), trigger = ref(null), menu = ref(null), searchInput = ref(null), list = ref(null)
const optionElements = ref([]), isOpen = ref(false), activeIndex = ref(-1), menuStyle = ref({}), localQuery = ref('')
const query = computed({ get: () => props.searchQuery ?? localQuery.value, set: value => { localQuery.value = value; emit('update:searchQuery', value) } })
let positionFrame = 0
const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype
const triggerId = computed(() => props.id || `${generatedId}-trigger`)
const listboxId = computed(() => `${triggerId.value}-listbox`)
const normalizeSearch = value => normalizeDigits(value).replaceAll('ي', 'ی').replaceAll('ك', 'ک').replace(/[\u064b-\u065f\u0670]/g, '').toLocaleLowerCase().trim()
const visibleOptions = computed(() => !props.searchable || props.remote || !query.value.trim() ? props.options : props.options.filter(option => option.alwaysVisible || normalizeSearch(option.label).includes(normalizeSearch(query.value))))
const selectedOption = computed(() => props.options.find(option => option.value === props.modelValue))
const selectedIndex = computed(() => visibleOptions.value.findIndex(option => option.value === props.modelValue))
const hasResults = computed(() => visibleOptions.value.some(option => !option.alwaysVisible))
function optionId(index) { return `${listboxId.value}-option-${index}` }
function setOptionElement(element, index) { optionElements.value[index] = element }
async function focusOption(index) {
  if (!visibleOptions.value.length) return
  activeIndex.value = (index + visibleOptions.value.length) % visibleOptions.value.length
  await nextTick()
  const element = optionElements.value[activeIndex.value]
  element?.focus({ preventScroll: true }); element?.scrollIntoView({ block: 'nearest' })
}
function positionMenu() {
  if (!trigger.value || !menu.value) return
  const padding = 12, gap = 8, maxHeight = props.searchable ? 350 : 230
  const rect = trigger.value.getBoundingClientRect(), viewport = window.visualViewport
  const top = viewport?.offsetTop || 0, left = viewport?.offsetLeft || 0
  const width = viewport?.width || window.innerWidth, height = viewport?.height || window.innerHeight
  const availableBelow = top + height - rect.bottom - padding - gap, availableAbove = rect.top - top - padding - gap
  const opensAbove = availableBelow < Math.min(menu.value.scrollHeight, maxHeight) && availableAbove > availableBelow
  const availableHeight = Math.max(0, opensAbove ? availableAbove : availableBelow)
  const menuHeight = Math.min(menu.value.scrollHeight, maxHeight, availableHeight), menuWidth = Math.min(Math.max(rect.width, props.searchable ? 280 : 0), width - padding * 2)
  const preferredLeft = getComputedStyle(trigger.value).direction === 'rtl' ? rect.right - menuWidth : rect.left
  menuStyle.value = { top: `${opensAbove ? rect.top - gap - menuHeight : rect.bottom + gap}px`, left: `${Math.min(Math.max(preferredLeft, left + padding), left + width - menuWidth - padding)}px`, width: `${menuWidth}px`, maxHeight: `${Math.min(maxHeight, availableHeight)}px` }
}
function trackDialogMotion(startTime) {
  if (!isOpen.value) return
  positionMenu()
  const dialog = root.value?.closest('dialog')
  if (!dialog || performance.now() - startTime > 500) return
  const transform = getComputedStyle(dialog).transform
  if (transform !== 'none' && transform !== 'matrix(1, 0, 0, 1, 0, 0)') positionFrame = window.requestAnimationFrame(() => trackDialogMotion(startTime))
}
async function openMenu(index = selectedIndex.value >= 0 ? selectedIndex.value : 0) {
  if (props.disabled || (!props.options.length && !props.searchable)) return
  isOpen.value = true
  emit('open')
  await nextTick()
  if (!isOpen.value || !menu.value) return
  if (supportsPopover) menu.value.showPopover()
  trackDialogMotion(performance.now())
  if (props.searchable) searchInput.value?.focus({ preventScroll: true })
  else focusOption(index)
}
function closeMenu({ restoreFocus = false } = {}) {
  if (!isOpen.value) return
  window.cancelAnimationFrame(positionFrame)
  if (supportsPopover && menu.value?.matches(':popover-open')) menu.value.hidePopover()
  isOpen.value = false; activeIndex.value = -1
  if (!props.remote) query.value = ''
  if (restoreFocus) nextTick(() => trigger.value?.focus())
}
function toggleMenu() { if (isOpen.value) closeMenu(); else openMenu() }
function selectOption(option) {
  if (props.disabled || !option) return
  emit('update:modelValue', option.value); emit('change', option.value)
  closeMenu({ restoreFocus: props.restoreFocusOnSelect })
}
function handleTriggerKeydown(event) {
  if (props.disabled) return
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault(); openMenu(selectedIndex.value >= 0 ? selectedIndex.value : event.key === 'ArrowUp' ? visibleOptions.value.length - 1 : 0)
  } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleMenu() }
}
function handleOptionKeydown(event, index) {
  if (event.key === 'ArrowDown') { event.preventDefault(); focusOption(index + 1) }
  else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (props.searchable && index === 0) { activeIndex.value = -1; searchInput.value?.focus({ preventScroll: true }) }
    else focusOption(index - 1)
  } else if (event.key === 'Home') { event.preventDefault(); focusOption(0) }
  else if (event.key === 'End') { event.preventDefault(); focusOption(visibleOptions.value.length - 1) }
  else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectOption(visibleOptions.value[index]) }
  else if (props.searchable && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault(); searchInput.value?.focus({ preventScroll: true }); updateSearch(query.value + event.key)
  }
}
function handleSearchKeydown(event) {
  if (event.isComposing) return
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); focusOption(event.key === 'ArrowDown' ? 0 : visibleOptions.value.length - 1) }
  else if (event.key === 'Enter') { event.preventDefault(); if (props.remote) emit('search-submit', query.value); else focusOption(0) }
}
function handleMenuKeydown(event) {
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeMenu({ restoreFocus: true }) }
  else if (event.key === 'Tab') {
    const visible = element => element.tabIndex >= 0 && !element.disabled && element.getClientRects().length
    const inside = [...menu.value.querySelectorAll('input, button, [tabindex]')].filter(visible)
    const boundary = event.shiftKey ? inside[0] : inside.at(-1)
    if (document.activeElement !== boundary) return
    const outside = [...document.querySelectorAll('a[href], button, input, textarea, [tabindex]')].filter(visible).filter(element => element === trigger.value || !root.value.contains(element))
    const target = event.shiftKey && document.activeElement === searchInput.value ? trigger.value : outside[outside.indexOf(trigger.value) + (event.shiftKey ? -1 : 1)] || trigger.value
    event.preventDefault(); closeMenu(); nextTick(() => target?.focus())
  }
}
function updateSearch(value) { query.value = value; activeIndex.value = -1; emit('search', value) }
function clearSearch() { updateSearch(''); searchInput.value?.focus() }
function handleDocumentPointerDown(event) { if (isOpen.value && !root.value?.contains(event.target)) closeMenu() }
function handleViewportChange() { if (isOpen.value) positionMenu() }
watch(() => props.modelValue, () => { if (isOpen.value) activeIndex.value = selectedIndex.value })
watch(visibleOptions, async (options, previous) => {
  const focusedOption = menu.value?.contains(document.activeElement) && document.activeElement?.classList.contains('base-select-option')
  const oldValue = previous?.[activeIndex.value]?.value
  optionElements.value = []
  if (!options.length && !props.searchable) { closeMenu(); return }
  activeIndex.value = -1
  await nextTick()
  if (!isOpen.value) return
  positionMenu()
  if (focusedOption) {
    const index = options.findIndex(option => option.value === oldValue)
    if (index >= 0) focusOption(index)
    else if (props.searchable) searchInput.value?.focus({ preventScroll: true })
    else focusOption(0)
  }
})
watch([() => props.loading, () => props.error, () => props.hasMore], async () => {
  const footerFocused = menu.value?.querySelector('.base-select-footer')?.contains(document.activeElement)
  await nextTick(); handleViewportChange()
  if (isOpen.value && footerFocused && !menu.value?.contains(document.activeElement)) searchInput.value?.focus({ preventScroll: true })
})
watch(() => props.disabled, disabled => { if (disabled) closeMenu() })
onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown, true)
  window.addEventListener('resize', handleViewportChange); window.addEventListener('scroll', handleViewportChange, true)
  window.visualViewport?.addEventListener('resize', handleViewportChange); window.visualViewport?.addEventListener('scroll', handleViewportChange)
})
onBeforeUnmount(() => {
  window.cancelAnimationFrame(positionFrame)
  if (supportsPopover && menu.value?.matches(':popover-open')) menu.value.hidePopover()
  document.removeEventListener('pointerdown', handleDocumentPointerDown, true)
  window.removeEventListener('resize', handleViewportChange); window.removeEventListener('scroll', handleViewportChange, true)
  window.visualViewport?.removeEventListener('resize', handleViewportChange); window.visualViewport?.removeEventListener('scroll', handleViewportChange)
})
</script>
<template>
  <div
    ref="root"
    class="base-select"
    :class="{ 'is-open': isOpen, 'is-disabled': disabled }"
  >
    <button
      v-bind="$attrs"
      :id="triggerId"
      ref="trigger"
      type="button"
      class="base-select-trigger"
      role="combobox"
      :aria-label="ariaLabel || undefined"
      aria-haspopup="listbox"
      :aria-controls="listboxId"
      :aria-expanded="isOpen"
      :aria-activedescendant="isOpen && activeIndex >= 0 ? optionId(activeIndex) : undefined"
      :disabled="disabled"
      @click="toggleMenu"
      @keydown="handleTriggerKeydown"
    >
      <span class="base-select-value"><span
        v-if="selectedOption?.tone"
        class="base-select-status-dot"
        :class="`is-${selectedOption.tone}`"
        aria-hidden="true"
      /><span>{{ selectedOption?.label || selectedLabel || placeholder }}</span></span>
      <BaseIcon
        name="arrow-down-01"
        class="base-select-chevron"
      />
    </button>
    <Transition name="base-select-menu">
      <div
        v-if="isOpen"
        ref="menu"
        class="base-select-options"
        :class="{ 'is-fallback': !supportsPopover, 'is-searchable': searchable }"
        :popover="supportsPopover ? 'manual' : undefined"
        :style="supportsPopover ? menuStyle : undefined"
        @keydown="handleMenuKeydown"
      >
        <div
          v-if="searchable"
          class="base-select-search"
        >
          <BaseIcon name="search-normal" />
          <input
            ref="searchInput"
            :value="query"
            type="search"
            :aria-label="searchLabel"
            :placeholder="searchPlaceholder"
            :aria-controls="listboxId"
            autocomplete="off"
            @input="updateSearch($event.target.value)"
            @keydown="handleSearchKeydown"
          />
          <button
            v-if="query"
            type="button"
            aria-label="پاک‌کردن جست‌وجو"
            @click="clearSearch"
          >
            <BaseIcon name="close-circle" />
          </button>
        </div>
        <p
          v-if="loading"
          class="base-select-message"
          role="status"
        >
          در حال دریافت گزینه‌ها…
        </p>
        <ul
          :id="listboxId"
          ref="list"
          class="base-select-list"
          role="listbox"
          :aria-labelledby="triggerId"
          :aria-busy="loading"
        >
          <li
            v-for="(option, index) in visibleOptions"
            :key="String(option.value)"
            role="presentation"
          >
            <button
              :id="optionId(index)"
              :ref="(element) => setOptionElement(element, index)"
              type="button"
              class="base-select-option"
              :class="{ 'is-selected': option.value === modelValue }"
              role="option"
              :aria-selected="option.value === modelValue"
              :tabindex="index === activeIndex ? 0 : -1"
              @click="selectOption(option)"
              @keydown="handleOptionKeydown($event, index)"
            >
              <span class="base-select-option-label"><span
                v-if="option.tone"
                class="base-select-status-dot"
                :class="`is-${option.tone}`"
                aria-hidden="true"
              /><span>{{ option.label }}</span></span>
              <BaseIcon
                v-if="option.value === modelValue"
                name="tick-circle"
                class="base-select-check"
              />
            </button>
          </li>
        </ul>
        <p
          v-if="searchable && !loading && !error && !hasResults"
          class="base-select-message"
          role="status"
        >
          {{ emptyText }}
        </p>
        <div
          v-if="error || hasMore"
          class="base-select-footer"
        >
          <p
            v-if="error"
            class="base-select-error"
            role="alert"
          >
            {{ error }}
          </p>
          <button
            v-if="error"
            type="button"
            :disabled="loading"
            @click="emit('retry')"
          >
            تلاش دوباره
          </button>
          <button
            v-else-if="hasMore"
            type="button"
            :disabled="loading"
            @click="emit('load-more')"
          >
            نمایش گزینه‌های بیشتر
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.base-select-options { display:flex; flex-direction:column; overflow:hidden; padding:0; }
.base-select-options[popover]:not(:popover-open) { display:none; }
.base-select-options.is-searchable { max-height:350px; }
.base-select-list { min-height:0; overflow:auto; margin:0; padding:6px; list-style:none; scrollbar-width:thin; scrollbar-color:var(--scrollbar-thumb) var(--scrollbar-track); }
.base-select-search { display:flex; align-items:center; flex-shrink:0; gap:8px; padding:10px 12px; border-bottom:1px solid var(--border); background:var(--surface); }
.base-select-search>.iconsax-icon { flex-shrink:0; width:18px; height:18px; color:var(--muted); }
.base-select-search input { width:100%; min-width:0; min-height:36px; border:0; border-radius:6px; background:transparent; color:var(--text); font:12px var(--font-sans); }
.base-select-search input:focus-visible { outline:0; box-shadow:none; }
.base-select-search:focus-within { box-shadow:inset 0 -2px var(--control-focus-border); }
.base-select-search input::-webkit-search-cancel-button { display:none; }
.base-select-search>button { display:grid; place-items:center; flex-shrink:0; width:30px; height:30px; border:0; border-radius:8px; background:var(--surface-soft); color:var(--muted); }
.base-select-search>button .iconsax-icon { width:17px; height:17px; }
.base-select-message { flex-shrink:0; margin:0; padding:10px 14px; font-size:11px; line-height:1.9; color:var(--muted); }
.base-select-footer { flex-shrink:0; padding:8px 12px; border-top:1px solid var(--border); background:var(--surface); }
.base-select-footer>button { display:block; width:100%; min-height:36px; padding:6px 10px; border:0; border-radius:8px; background:var(--primary-light); color:var(--primary); font:11px var(--font-sans); }
.base-select-error { margin:0 0 8px; font-size:11px; line-height:1.9; color:var(--danger); }
@media(forced-colors:active) { .base-select-search input:focus-visible { outline:2px solid Highlight; } }
</style>
