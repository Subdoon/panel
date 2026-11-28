<script setup>
import { computed, ref, watch } from 'vue'
import BaseButton from '../base/BaseButton.vue'
import BaseEmptyState from '../base/BaseEmptyState.vue'
import BaseErrorState from '../base/BaseErrorState.vue'
import BaseFormField from '../base/BaseFormField.vue'
import BaseRefreshButton from '../base/BaseRefreshButton.vue'
import BaseSelect from '../base/BaseSelect.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import PostSeasonOverrideDialog from './PostSeasonOverrideDialog.vue'
import { useAdminRegion } from '../../composables/useAdminRegion.js'
import { adminPermissions } from '../../services/adminSession.js'
import { readPostSeasons, seasonPermissions } from '../../services/postSeasons.js'
import { languageLabels } from '../../utils/dashboard.js'
import { canAccess } from '../../utils/permissions.js'
import { postNumber } from '../../utils/posts.js'
import { seasonEpisodes, seasonLabels } from '../../utils/seasonCoverage.js'
import { formatSubSourceTime } from '../../utils/subSourceTime.js'

const props = defineProps({ postId: { type: [Number, String], required: true } })
defineEmits(['pending'])
const selected = ref(null), editing = ref(null)
const canRead = () => canAccess(adminPermissions.value, seasonPermissions.list)
const canEdit = computed(() => canAccess(adminPermissions.value, seasonPermissions.update))
const { state, load } = useAdminRegion(signal => readPostSeasons(props.postId, signal), canRead)
watch([() => props.postId, canRead], () => { selected.value = null; editing.value = null; load() }, { immediate: true })
const season = computed(() => state.data?.find(row => row.number === selected.value) ?? state.data?.[0])
const options = computed(() => (state.data ?? []).map(row => ({ value: row.number, label: `فصل ${postNumber(row.number)}` })))
const episodes = computed(() => season.value ? seasonEpisodes(season.value) : [])
const covered = computed(() => episodes.value.filter(row => row.languages.length).length)
function saved(row) {
  state.data = state.data.map(previous => previous.number === row.number ? row : previous)
  editing.value = null
}
</script>
<template>
  <section
    class="editor-section season-panel"
    aria-label="فصل‌ها و پوشش زیرنویس"
  >
    <header class="editor-section-heading season-heading">
      <h3>فصل‌ها و پوشش زیرنویس</h3>
      <BaseRefreshButton
        label="به‌روزرسانی فصل‌ها"
        :loading="state.loading"
        :disabled="Boolean(editing)"
        @click="load"
      />
    </header>
    <div
      v-if="state.loading"
      class="season-loading"
      role="status"
      aria-label="در حال دریافت اطلاعات فصل‌ها"
    >
      <BaseSkeleton
        v-for="n in 4"
        :key="n"
      />
    </div>
    <BaseErrorState
      v-else-if="state.error"
      :message="state.error"
      :retryable="![403, 404].includes(state.status)"
      @retry="load"
    />
    <BaseEmptyState
      v-else-if="!season"
      title="فصلی ثبت نشده است"
      description="پس از شناسایی فصل، وضعیت آن و زیرنویس قسمت‌ها اینجا نمایش داده می‌شود."
      compact
    />
    <template v-else>
      <div class="season-toolbar">
        <BaseFormField
          v-slot="{ control }"
          label="انتخاب فصل"
        >
          <BaseSelect
            v-bind="control"
            :model-value="season.number"
            :options="options"
            @update:model-value="selected = $event"
          />
        </BaseFormField>
        <BaseButton
          v-if="canEdit"
          variant="secondary"
          @click="editing = season"
        >
          تغییر وضعیت فصل
        </BaseButton>
      </div>
      <dl class="season-status">
        <div><dt>تشخیص خودکار</dt><dd>{{ seasonLabels[season.automatic] }}</dd></div>
        <div><dt>تنظیم مدیر</dt><dd>{{ seasonLabels[season.override] }}</dd></div>
        <div><dt>وضعیت مؤثر فصل</dt><dd>{{ seasonLabels[season.effective] }}</dd></div>
        <div><dt>آخرین بررسی به وقت تهران</dt><dd><bdi>{{ formatSubSourceTime(season.checked_at) }}</bdi></dd></div>
      </dl>
      <div class="editor-section-heading season-heading">
        <h3>پوشش قسمت‌ها</h3><small v-if="episodes.length">{{ postNumber(covered) }} از {{ postNumber(episodes.length) }} قسمت دارای زیرنویس</small>
      </div>
      <div
        v-if="episodes.length"
        class="table-scroll"
        role="region"
        aria-label="پوشش زیرنویس هر قسمت"
        tabindex="0"
      >
        <table class="season-coverage">
          <thead>
            <tr>
              <th scope="col">
                قسمت
              </th><th scope="col">
                زیرنویس‌های موجود
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in episodes"
              :key="row.number"
            >
              <th scope="row">
                قسمت {{ postNumber(row.number) }}<small v-if="!row.expected">خارج از فهرست مورد انتظار</small>
              </th>
              <td>
                <ul v-if="row.languages.length">
                  <li
                    v-for="language in row.languages"
                    :key="language"
                  >
                    <bdi>{{ languageLabels[language] ?? language }}</bdi>
                  </li>
                </ul><span v-else>بدون زیرنویس</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p
        v-else
        class="season-note"
      >
        هنوز اطلاعاتی از قسمت‌های این فصل ثبت نشده است.
      </p>
    </template>
    <PostSeasonOverrideDialog
      :post-id="postId"
      :season="editing"
      @pending="$emit('pending', $event)"
      @saved="saved"
      @close="editing = null"
    />
  </section>
</template>
<style scoped>
.season-heading, .season-toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.season-toolbar { align-items: flex-end; }
.season-toolbar .admin-field { flex: 1 1 150px; max-width: 240px; }
.season-status { display: grid; grid-template-columns: repeat(auto-fit, minmax(128px, 1fr)); gap: 16px; margin: 20px 0 26px; padding: 16px; border-radius: 12px; background: var(--surface-soft); }
.season-status dt, .season-heading small, .season-note { color: var(--muted); font-size: 11px; }
.season-status dd { margin-block-start: 6px; font-size: 13px; }
.season-coverage { width: 100%; border-collapse: collapse; font-size: 12px; }
.season-coverage :is(td, th) { text-align: start; padding: 10px 12px; border-block-end: 1px solid var(--border); }
.season-coverage thead { background: var(--surface-soft); }
.season-coverage ul { display: flex; flex-wrap: wrap; gap: 6px; }
.season-coverage li { border-radius: 6px; background: var(--primary-light); color: var(--primary); padding: 3px 9px; }
.season-coverage td > span { color: var(--muted); }
.season-coverage th small { display: block; color: var(--muted); font-weight: 400; }
.season-loading { display: grid; gap: 14px; }
.season-loading > * { height: 44px; }
.season-loading > :first-child { height: 82px; }
</style>
