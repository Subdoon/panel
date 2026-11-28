<script setup>
import { computed, ref, watch } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseEditorDialog from '../base/BaseEditorDialog.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseSelect from '../base/BaseSelect.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import { useAdminRegion } from '../../composables/useAdminRegion.js'
import { adminPermissions } from '../../services/adminSession.js'
import { readPostSeasons, seasonPermissions, updateSeason } from '../../services/postSeasons.js'
import { toast } from '../../services/toast.js'
import { languageLabels } from '../../utils/dashboard.js'
import { formatApiDateTime } from '../../utils/dates.js'
import { canAccess } from '../../utils/permissions.js'
import { postNumber } from '../../utils/posts.js'

const props = defineProps({ postId: { type: [Number, String], required: true } })
const emit = defineEmits(['pending'])
const open = ref(false), selected = ref(null), mode = ref('auto'), reason = ref(''), errors = ref({}), pending = ref(false)
const canRead = computed(() => canAccess(adminPermissions.value, seasonPermissions.list))
const canEdit = computed(() => canAccess(adminPermissions.value, seasonPermissions.update))
const { state, load } = useAdminRegion(signal => readPostSeasons(props.postId, signal), () => open.value && canRead.value)
const labels = { auto: 'خودکار', unknown: 'نامشخص', open: 'در حال پخش', ended: 'پایان‌یافته' }
const options = ['auto', 'open', 'ended'].map(value => ({ value, label: labels[value] }))
const episodes = values => values.map(postNumber).join('، ') || 'ثبت نشده'

function edit(row) {
  selected.value = row.number
  mode.value = row.override
  reason.value = ''
  errors.value = {}
}
async function save() {
  if (pending.value || !canEdit.value || !open.value) return
  errors.value = {}
  if (!reason.value.trim()) { errors.value.reason = 'دلیل تغییر را وارد کنید.'; return }
  const id = props.postId, number = selected.value
  pending.value = true
  emit('pending', true)
  try {
    const row = await updateSeason(id, number, { override: mode.value, reason: reason.value.trim() })
    if (props.postId !== id || !canRead.value || !open.value) return
    state.data = state.data.map(item => item.number === number ? row : item)
    selected.value = null
    toast.success('وضعیت فصل ذخیره شد.')
  } catch (error) {
    if (error.status === 422 && Object.keys(error.errors).length) errors.value = error.errors
    else toast.apiError(error)
  } finally { pending.value = false; emit('pending', false) }
}
watch([open, canRead, () => props.postId], () => {
  selected.value = null
  if (!canRead.value) open.value = false
  load()
})
</script>

<template>
  <BaseButton
    v-if="canRead"
    variant="secondary"
    @click="open = true"
  >
    مدیریت فصل‌های زیرنویس
  </BaseButton>
  <BaseEditorDialog
    :open="open"
    title="فصل‌ها و پوشش زیرنویس"
    :pending="pending"
    @close="open = false"
  >
    <BaseSkeleton
      v-if="state.loading"
      style="height: 110px"
    />
    <BaseErrorState
      v-else-if="state.error"
      :message="state.error"
      :retryable="![403, 404].includes(state.status)"
      @retry="load"
    />
    <BaseEmptyState
      v-else-if="!state.data?.length"
      title="فصلی ثبت نشده است"
      description="پس از شناسایی فصل، وضعیت و قسمت‌های دارای زیرنویس اینجا نمایش داده می‌شوند."
      compact
    />
    <article
      v-for="row in state.data"
      v-else
      :key="row.number"
      class="season"
    >
      <header><h3>فصل {{ postNumber(row.number) }}</h3><strong>{{ labels[row.effective] }}</strong></header>
      <dl>
        <div><dt>تشخیص خودکار</dt><dd>{{ labels[row.automatic] }}</dd></div>
        <div><dt>تنظیم مدیر</dt><dd>{{ labels[row.override] }}</dd></div>
        <div><dt>آخرین بررسی</dt><dd><bdi>{{ formatApiDateTime(row.checked_at) }}</bdi></dd></div>
        <div><dt>قسمت‌های مورد انتظار</dt><dd>{{ episodes(row.expected_episodes) }}</dd></div>
        <div
          v-for="(values, language) in row.coverage"
          :key="language"
        >
          <dt>زیرنویس {{ languageLabels[language] || language }}</dt><dd>{{ episodes(values) }}</dd>
        </div>
      </dl>
      <form
        v-if="selected === row.number && canEdit"
        @submit.prevent="save"
      >
        <BaseFormField
          v-slot="{ control }"
          label="وضعیت فصل"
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
          <input
            v-bind="control"
            v-model="reason"
            maxlength="255"
            :disabled="pending"
          />
        </BaseFormField>
        <p>با ذخیرهٔ این تغییر، آرشیوهای زیرنویس فصل بازسازی می‌شوند.</p>
        <footer>
          <BaseButton
            type="submit"
            :disabled="pending"
          >
            ذخیره وضعیت فصل
          </BaseButton><BaseButton
            variant="secondary"
            :disabled="pending"
            @click="selected = null"
          >
            انصراف
          </BaseButton>
        </footer>
      </form>
      <BaseButton
        v-else-if="canEdit && selected === null"
        variant="secondary"
        @click="edit(row)"
      >
        تغییر وضعیت فصل
      </BaseButton>
    </article>
  </BaseEditorDialog>
</template>

<style scoped>
.season { display: grid; gap: 14px; border: 1px solid var(--border); border-radius: 14px; padding: 16px; }
header, footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
h3 { font-size: 14px; }
header strong { color: var(--primary); font-size: 11px; }
dl, form { display: grid; gap: 10px; margin: 0; }
dl > div { display: flex; flex-wrap: wrap; gap: 8px; font-size: 12px; }
dt, p { color: var(--muted); }
dd { margin: 0; }
form { border-top: 1px solid var(--border); padding-top: 14px; }
p { font-size: 11px; }
footer { justify-content: start; }
</style>
