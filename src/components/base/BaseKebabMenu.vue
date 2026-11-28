<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import BaseIcon from './BaseIcon.vue'

const props = defineProps({
  items: { type: Array, required: true },
  label: { type: String, default: 'عملیات بیشتر' },
})

const emit = defineEmits(['select'])

const menuId = `${useId()}-kebab-menu`
const root = ref(null)
const trigger = ref(null)
const menu = ref(null)
const itemElements = ref([])
const menuStyle = ref({})
const isOpen = ref(false)

function enabledIndexes() {
  return props.items.reduce((indexes, item, index) => {
    if (!item.disabled) indexes.push(index)
    return indexes
  }, [])
}

function setItemElement(element, index) {
  if (element) itemElements.value[index] = element
}

function positionMenu() {
  if (!trigger.value || !menu.value) return

  const viewportPadding = 12
  const gap = 8
  const triggerRect = trigger.value.getBoundingClientRect()
  const menuRect = menu.value.getBoundingClientRect()
  let left = triggerRect.right - menuRect.width
  let top = triggerRect.bottom + gap

  left = Math.min(Math.max(left, viewportPadding), window.innerWidth - menuRect.width - viewportPadding)

  if (top + menuRect.height > window.innerHeight - viewportPadding) {
    top = Math.max(viewportPadding, triggerRect.top - menuRect.height - gap)
  }

  menuStyle.value = {
    left: `${left}px`,
    top: `${top}px`,
  }
}

function focusItem(index) {
  const availableIndexes = enabledIndexes()
  if (!availableIndexes.length) return

  const currentPosition = availableIndexes.indexOf(index)
  const normalizedPosition = currentPosition >= 0 ? currentPosition : 0
  itemElements.value[availableIndexes[normalizedPosition]]?.focus()
}

async function openMenu(focusLast = false) {
  if (!props.items.length) return

  isOpen.value = true
  await nextTick()
  positionMenu()
  const availableIndexes = enabledIndexes()
  const targetIndex = focusLast ? availableIndexes.at(-1) : availableIndexes[0]
  if (targetIndex !== undefined) itemElements.value[targetIndex]?.focus({ preventScroll: true })
}

function closeMenu({ restoreFocus = false } = {}) {
  if (!isOpen.value) return

  isOpen.value = false
  itemElements.value = []
  if (restoreFocus) nextTick(() => trigger.value?.focus())
}

function toggleMenu() {
  if (isOpen.value) closeMenu()
  else openMenu()
}

function selectItem(item) {
  if (item.disabled) return
  closeMenu()
  emit('select', item.id)
}

function handleTriggerKeydown(event) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    openMenu()
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    openMenu(true)
  } else if (event.key === 'Escape') {
    closeMenu()
  }
}

function handleItemKeydown(event, index) {
  const availableIndexes = enabledIndexes()
  const currentPosition = availableIndexes.indexOf(index)

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const offset = event.key === 'ArrowDown' ? 1 : -1
    const nextPosition = (currentPosition + offset + availableIndexes.length) % availableIndexes.length
    focusItem(availableIndexes[nextPosition])
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    focusItem(event.key === 'Home' ? availableIndexes[0] : availableIndexes.at(-1))
  } else if (event.key === 'Escape') {
    event.preventDefault()
    closeMenu({ restoreFocus: true })
  } else if (event.key === 'Tab') {
    closeMenu()
  }
}

function handleDocumentPointerDown(event) {
  if (!isOpen.value) return
  if (root.value?.contains(event.target) || menu.value?.contains(event.target)) return
  closeMenu()
}

function handleViewportChange() {
  if (!isOpen.value) return
  const bounds = trigger.value.getBoundingClientRect()
  if (bounds.bottom <= 0 || bounds.top >= window.innerHeight || bounds.right <= 0 || bounds.left >= window.innerWidth) closeMenu()
  else positionMenu()
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown, true)
  window.addEventListener('resize', handleViewportChange)
  window.addEventListener('scroll', handleViewportChange, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown, true)
  window.removeEventListener('resize', handleViewportChange)
  window.removeEventListener('scroll', handleViewportChange, true)
})
</script>

<template>
  <div
    ref="root"
    class="base-kebab"
  >
    <button
      ref="trigger"
      type="button"
      class="base-kebab-trigger"
      :class="{ 'is-open': isOpen }"
      :aria-label="label"
      aria-haspopup="menu"
      :aria-controls="menuId"
      :aria-expanded="isOpen"
      @click="toggleMenu"
      @keydown="handleTriggerKeydown"
    >
      <span
        class="base-kebab-dots"
        aria-hidden="true"
      >
        <i />
        <i />
        <i />
      </span>
    </button>

    <Teleport to="body">
      <Transition name="kebab-menu">
        <ul
          v-if="isOpen"
          :id="menuId"
          ref="menu"
          class="base-kebab-menu"
          :style="menuStyle"
          role="menu"
          :aria-label="label"
        >
          <li
            v-for="(item, index) in items"
            :key="item.id"
            role="presentation"
          >
            <button
              :ref="(element) => setItemElement(element, index)"
              type="button"
              class="base-kebab-item"
              :class="item.tone ? `is-${item.tone}` : undefined"
              role="menuitem"
              :disabled="item.disabled"
              :title="item.hint"
              @click="selectItem(item)"
              @keydown="handleItemKeydown($event, index)"
            >
              <span class="base-kebab-item-icon"><BaseIcon :name="item.icon" /></span>
              <span>{{ item.label }}</span>
            </button>
          </li>
        </ul>
      </Transition>
    </Teleport>
  </div>
</template>
