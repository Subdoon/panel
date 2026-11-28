<script setup>
import { nextTick, ref } from 'vue'
import BaseButton from './BaseButton.vue'
import BaseIcon from './BaseIcon.vue'
import { closeAnimatedDialog, showAnimatedDialog } from '../../services/dialogMotion.js'
import { toPersianDigits } from '../../utils/digits.js'

defineProps({
  disabled: Boolean,
  iconOnly: Boolean,
  activeCount: { type: Number, default: 0 },
  title: { type: String, default: 'فیلترها و مرتب‌سازی' },
  dialogClass: { type: String, default: '' },
  description: { type: String, default: 'گزینه‌های موردنظر را انتخاب و اعمال کنید.' },
})
const emit = defineEmits(['open', 'apply', 'reset'])
const dialog = ref(null)

async function open() {
  emit('open')
  await nextTick()
  showAnimatedDialog(dialog.value)
}

function close() {
  closeAnimatedDialog(dialog.value)
}

function apply() {
  const action = { shouldClose: true, keepOpen() { this.shouldClose = false } }
  emit('apply', action)
  if (action.shouldClose) close()
}
</script>

<template>
  <BaseButton
    :disabled="disabled"
    aria-haspopup="dialog"
    variant="secondary"
    class="listing-filter-trigger"
    :class="{ 'listing-filter-trigger--icon-only': iconOnly }"
    :title="iconOnly ? title : undefined"
    :aria-label="activeCount ? `فیلترها، ${toPersianDigits(activeCount)} گزینه فعال` : 'فیلترها'"
    @click="open"
  >
    <BaseIcon :name="iconOnly ? 'filter' : 'setting-2'" />
    <span
      v-if="!iconOnly"
      class="listing-filter-label"
    >فیلترها</span>
    <span
      v-if="activeCount"
      class="listing-filter-count"
    >{{ toPersianDigits(activeCount) }}</span>
  </BaseButton>

  <Teleport to="body">
    <dialog
      ref="dialog"
      class="app-dialog profile-dialog listing-filter-dialog dialog-frame"
      :class="dialogClass"
      :aria-label="title"
      @cancel.prevent="close"
      @click="($event.target === dialog) && close()"
    >
      <form
        class="listing-filter-content dialog-frame-layout"
        @submit.prevent="apply"
      >
        <header class="listing-filter-header dialog-frame-header">
          <div>
            <h2>{{ title }}</h2>
          </div>
          <button
            type="button"
            class="icon-button"
            aria-label="بستن فیلترها"
            @click="close"
          >
            <BaseIcon name="close-circle" />
          </button>
        </header>
        <div class="dialog-frame-body">
          <div
            v-if="description"
            class="dialog-frame-description"
          >
            <p>{{ description }}</p>
          </div>
          <div class="listing-filter-fields">
            <slot />
          </div>
          <footer class="listing-filter-footer">
            <BaseButton
              type="button"
              variant="secondary"
              @click="emit('reset')"
            >
              پاک کردن
            </BaseButton>
            <BaseButton type="submit">
              اعمال فیلترها
            </BaseButton>
          </footer>
        </div>
      </form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.listing-filter-trigger--icon-only { position: relative; flex: none; justify-content: center; width: 40px; height: 40px; min-height: 40px; padding: 0; border: 0; border-radius: 10px; background: transparent; }
.listing-filter-trigger--icon-only:hover { background: var(--primary-light); color: var(--primary); }
.listing-filter-trigger--icon-only .listing-filter-count { position: absolute; inset-block-start: -2px; inset-inline-end: -2px; min-width: 17px; height: 17px; padding-inline: 3px; border: 2px solid var(--surface-soft); background: var(--primary); color: #fff; font-size: 9px; }
</style>
