<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseIcon from '../base/BaseIcon.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseSelect from '../base/BaseSelect.vue'
import { useCreatePostFromImdb } from '../../composables/useCreatePostFromImdb.js'
import { postStatuses } from '../../utils/posts.js'
import { closeAnimatedDialog, showAnimatedDialog } from '../../services/dialogMotion.js'

const props = defineProps({ open: Boolean, allowed: Boolean })
const emit = defineEmits(['close', 'created'])
const dialog = ref(null), id = useId()
const { draft, errors, pending, submit, reset } = useCreatePostFromImdb(computed(() => props.allowed))
let opener
async function close() { if (!pending.value) await closeAnimatedDialog(dialog.value) }
function closed() { emit('close'); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
async function save() {
  const post = await submit()
  if (post) { await close(); emit('created', post) }
  else { await nextTick(); dialog.value?.querySelector('[aria-invalid="true"]')?.focus() }
}
watch(() => props.open, async value => {
  if (!value || !props.allowed) { close(); return }
  opener = document.activeElement
  reset()
  await nextTick()
  if (props.open && props.allowed) showAnimatedDialog(dialog.value)
})
watch(() => props.allowed, value => { if (!value) close() })
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="app-dialog profile-dialog dialog-frame post-imdb-dialog"
      :aria-labelledby="`${id}-title`"
      @cancel.prevent="close"
      @close="closed"
      @click="($event.target === dialog) && close()"
      @sheet-dismiss="pending && $event.preventDefault()"
    >
      <form
        class="dialog-frame-layout"
        @submit.prevent="save"
      >
        <header class="dialog-frame-header">
          <h2 :id="`${id}-title`">
            افزودن از IMDb
          </h2>
          <button
            type="button"
            class="dialog-frame-close"
            aria-label="بستن افزودن از IMDb"
            :disabled="pending"
            @click="close"
          >
            <BaseIcon name="close-circle" />
          </button>
        </header>
        <div
          class="dialog-frame-body post-imdb-body"
          :aria-busy="pending"
        >
          <p class="post-imdb-note">
            شناسه یا لینک عنوان را وارد کنید تا اطلاعات فیلم یا سریال دریافت و پست ساخته شود.
          </p>
          <BaseFormField
            v-slot="{ control }"
            label="شناسه یا لینک IMDb"
            :error="errors.imdb_id"
            hint="لینک صفحه فیلم یا سریال در IMDb نیز پذیرفته می‌شود."
            required
          >
            <input
              v-bind="control"
              v-model="draft.imdb_id"
              dir="ltr"
              type="text"
              maxlength="2048"
              autocomplete="off"
              spellcheck="false"
              autofocus
              :disabled="pending"
              placeholder="tt1234567"
            />
          </BaseFormField>
          <BaseFormField
            v-slot="{ control }"
            label="وضعیت اولیه انتشار"
            :error="errors.status"
          >
            <BaseSelect
              v-bind="control"
              v-model="draft.status"
              :options="postStatuses"
              :disabled="pending"
            />
          </BaseFormField>
          <p
            v-if="pending"
            role="status"
            class="post-imdb-note"
          >
            در حال دریافت اطلاعات و افزودن پست؛ لطفاً منتظر بمانید…
          </p>
          <footer class="post-imdb-footer">
            <BaseButton
              variant="secondary"
              :disabled="pending"
              @click="close"
            >
              انصراف
            </BaseButton>
            <BaseButton
              type="submit"
              :disabled="pending || !allowed"
            >
              {{ pending ? 'در حال افزودن…' : 'دریافت و افزودن پست' }}
            </BaseButton>
          </footer>
        </div>
      </form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.post-imdb-dialog { width: min(500px, calc(100vw - 32px)); }
.post-imdb-body { display: grid; gap: 18px; }
.post-imdb-note { color: var(--muted); font-size: 11px; line-height: 2; }
.post-imdb-footer { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; padding-top: 16px; border-top: 1px solid var(--border); }
@media (max-width: 760px) { .post-imdb-dialog { width: 100%; } .post-imdb-footer .base-button { flex: 1; } }
</style>
