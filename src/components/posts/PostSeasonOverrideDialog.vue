<script setup>
import { computed, onScopeDispose, ref, useId, watch } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseDraftDialog from '../base/BaseDraftDialog.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseSelect from '../base/BaseSelect.vue'
import { adminPermissions } from '../../services/adminSession.js'
import { seasonPermissions, updateSeason } from '../../services/postSeasons.js'
import { toast } from '../../services/toast.js'
import { canAccess } from '../../utils/permissions.js'
import { postNumber } from '../../utils/posts.js'
import { seasonLabels } from '../../utils/seasonCoverage.js'

const props = defineProps({ postId: { type: [Number, String], required: true }, season: { type: Object, default: null } })
const emit = defineEmits(['close', 'saved', 'pending'])
const formId = useId(), mode = ref('auto'), reason = ref(''), errors = ref({}), message = ref(''), pending = ref(false)
const canEdit = computed(() => canAccess(adminPermissions.value, seasonPermissions.update))
const dirty = computed(() => Boolean(props.season && (mode.value !== props.season.override || reason.value)))
const options = ['auto', 'open', 'ended'].map(value => ({ value, label: seasonLabels[value] }))
let request
function reset() {
  request?.abort()
  request = null
  if (pending.value) emit('pending', false)
  pending.value = false
  mode.value = props.season?.override ?? 'auto'
  reason.value = ''
  errors.value = {}
  message.value = ''
}
watch([() => props.season, () => props.postId, canEdit], () => {
  reset()
  if (!canEdit.value && props.season) emit('close')
}, { immediate: true, flush: 'sync' })
onScopeDispose(reset)
async function save() {
  if (!props.season || !canEdit.value || pending.value || mode.value === props.season.override) return
  errors.value = {}
  message.value = ''
  const note = reason.value.trim()
  if (!note || [...note].length > 255) {
    errors.value.reason = 'دلیل تغییر را در ۱ تا ۲۵۵ نویسه وارد کنید.'
    return
  }
  const controller = new AbortController()
  request = controller
  pending.value = true
  emit('pending', true)
  try {
    const row = await updateSeason(props.postId, props.season.number, { override: mode.value, reason: note }, controller.signal)
    if (controller.signal.aborted) return
    emit('saved', row)
    toast.success('وضعیت فصل ذخیره شد.')
  } catch (error) {
    if (controller.signal.aborted || error.code === 'session_ended') return
    errors.value = error.errors ?? {}
    if (!errors.value.reason && !errors.value.override) message.value = error.message
  } finally {
    if (request === controller) {
      request = null
      pending.value = false
      emit('pending', false)
    }
  }
}
</script>
<template>
  <BaseDraftDialog
    :open="Boolean(season) && canEdit"
    :pending="pending"
    :dirty="dirty"
    :title="`تغییر وضعیت فصل ${postNumber(season?.number ?? 0)}`"
    @close="$emit('close')"
  >
    <form
      v-if="season"
      :id="formId"
      class="season-form"
      novalidate
      @submit.stop.prevent="save"
    >
      <BaseFormField
        v-slot="{ control }"
        label="وضعیت فصل"
        :hint="`تشخیص خودکار فعلی: ${seasonLabels[season.automatic]}`"
        :error="errors.override"
      >
        <BaseSelect
          v-bind="control"
          v-model="mode"
          :options="options"
          :disabled="pending"
        />
      </BaseFormField>
      <BaseFormField
        v-slot="{ control }"
        label="دلیل تغییر"
        :error="errors.reason"
        required
      >
        <textarea
          v-bind="control"
          v-model="reason"
          rows="3"
          maxlength="255"
          :disabled="pending"
        />
      </BaseFormField>
      <p>با ذخیرهٔ وضعیت، بازسازی آرشیو زیرنویس در صف قرار می‌گیرد.</p>
      <p
        v-if="message"
        class="season-error"
        role="alert"
      >
        {{ message }}
      </p>
    </form>
    <template #footer="{ close }">
      <BaseButton
        variant="secondary"
        :disabled="pending"
        @click="close"
      >
        انصراف
      </BaseButton>
      <BaseButton
        :form="formId"
        type="submit"
        :disabled="pending || mode === season?.override"
      >
        {{ pending ? 'در حال ذخیره…' : 'ذخیره وضعیت فصل' }}
      </BaseButton>
    </template>
  </BaseDraftDialog>
</template>
<style scoped>
.season-form { display: grid; gap: 16px; }
.season-form p { color: var(--muted); font-size: 12px; line-height: 2; }
.season-form .season-error { color: var(--danger); }
</style>
