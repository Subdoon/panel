<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '../components/base/BaseButton.vue'
import BaseCard from '../components/base/BaseCard.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import BaseEmptyState from '../components/base/BaseEmptyState.vue'
import BaseRefreshButton from '../components/base/BaseRefreshButton.vue'
import BaseListingSearch from '../components/base/BaseListingSearch.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import SettingEditor from '../components/settings/SettingEditor.vue'
import PostSeoSettings from '../components/settings/PostSeoSettings.vue'
import { useSettings } from '../composables/useSettings.js'
import { useDraftGuard } from '../composables/useDraftGuard.js'
import { usePageLoading } from '../composables/usePageLoading.js'
import { settingGroups, settingFields, settingPermissions } from '../config/settings.js'
import { adminPermissions } from '../services/adminSession.js'
import { postContentPermissions } from '../services/postContent.js'
import { postSeoPermissions } from '../services/postSeo.js'
import { canAccess } from '../utils/permissions.js'
import { settingDirty, settingsSearch } from '../utils/settings.js'
import { toPersianDigits } from '../utils/digits.js'
import '../styles/management.css'
import '../styles/settings.css'

const route = useRoute(), router = useRouter()
const search = ref(''), tablist = ref(null), heading = ref(null)
const seoDirty = ref(false), seoBusy = ref(false)
const contentDirty = ref(false), contentBusy = ref(false)
const canReadContent = computed(() => canAccess(adminPermissions.value, postContentPermissions.read))
const canReadSeo = computed(() => canAccess(adminPermissions.value, postSeoPermissions.read))
const canUseGeneral = computed(() => Object.values(settingPermissions).some(key => canAccess(adminPermissions.value, key)))
const seoGroup = { id: 'post-seo', title: 'سئوی خودکار', icon: 'global', description: 'تولید عنوان و توضیح متای پست‌ها', note: 'تکمیل اولیهٔ پست‌های موجود گروهی انجام می‌شود. تغییر زیرنویس در نوبت سریع بررسی می‌شود.', fields: [] }
const contentGroup = { id: 'post-content', title: 'معرفی خودکار', icon: 'document-text', description: 'تولید و بررسی معرفی فیلم و سریال', note: 'معرفی پست‌های خالی خودکار ذخیره می‌شود. هنگام تغییر آرشیو، فقط عبارت‌های مرتبط با زیرنویس به‌روز می‌شوند.', fields: [] }
const automationGroups = [seoGroup, contentGroup]
const groups = computed(() => [...(canUseGeneral.value ? settingGroups : []), ...(canReadSeo.value ? [seoGroup] : []), ...(canReadContent.value ? [contentGroup] : [])])
const activeTab = computed(() => groups.value.some(group => group.id === route.query.section) ? route.query.section : 'overview')
const automationTab = computed(() => automationGroups.some(group => group.id === activeTab.value))
const tabs = computed(() => [{ id: 'overview', title: 'نمای کلی', icon: 'category' }, ...groups.value])
const activeGroup = computed(() => groups.value.find(group => group.id === activeTab.value))
const visibleFields = computed(() => search.value && canUseGeneral.value ? settingFields.filter(field => settingsSearch(`${field.title} ${field.description} ${field.key}`).includes(settingsSearch(search.value))) : activeGroup.value?.fields || [])
const sections = computed(() => {
  const grouped = new Map()
  for (const field of visibleFields.value) {
    const title = search.value ? settingGroups.find(group => group.fields.includes(field)).title : field.section || activeGroup.value.title
    if (!grouped.has(title)) grouped.set(title, [])
    grouped.get(title).push(field)
  }
  return [...grouped].map(([title, fields]) => ({ title, fields }))
})
const { states, canRead, canEdit, dirty, dirtyCount: generalDirtyCount, busy, loading, load, refresh, edit, addWord, reset, save } = useSettings(visibleFields)
usePageLoading(loading)
const dirtyCount = computed(() => generalDirtyCount.value + Number(seoDirty.value) + Number(contentDirty.value))
const { leaveOpen, resolveLeave } = useDraftGuard(computed(() => dirty.value || seoDirty.value || contentDirty.value), computed(() => busy.value || seoBusy.value || contentBusy.value))
const panelTitle = computed(() => search.value ? 'نتایج جست‌وجو' : activeGroup.value?.title || 'بخش‌های تنظیمات')
const panelDescription = computed(() => search.value ? `${toPersianDigits(visibleFields.value.length)} گزینه در همه بخش‌ها` : activeGroup.value?.description || '')
const loadedCount = computed(() => visibleFields.value.filter(field => states[field.key].resource).length)
const failedCount = computed(() => visibleFields.value.filter(field => states[field.key].loadError).length)
onMounted(() => tablist.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
function groupDraftCount(group) {
  if (group.id === seoGroup.id) return Number(seoDirty.value)
  if (group.id === contentGroup.id) return Number(contentDirty.value)
  return group.fields?.filter(field => settingDirty(states[field.key])).length || 0
}
async function selectTab(id, focus = false) {
  search.value = ''
  await router.replace({ query: { ...route.query, section: id === 'overview' ? undefined : id } })
  if (focus) { await nextTick(); heading.value?.focus({ preventScroll: true }); heading.value?.scrollIntoView({ block: 'nearest' }) }
}
async function handleTabKeydown(event, id) {
  const index = tabs.value.findIndex(tab => tab.id === id)
  let next
  if (event.key === 'ArrowLeft') next = (index + 1) % tabs.value.length
  else if (event.key === 'ArrowRight') next = (index - 1 + tabs.value.length) % tabs.value.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = tabs.value.length - 1
  else return
  event.preventDefault()
  await selectTab(tabs.value[next].id)
  await nextTick()
  const button = tablist.value?.querySelector('[aria-selected="true"]')
  button?.focus({ preventScroll: true }); button?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
</script>

<template>
  <div class="settings-page">
    <BaseCard class="settings-hero">
      <div class="settings-hero__content">
        <h2>تنظیمات ساب‌دون</h2>
        <p>هویت سایت، بلاگ، زیرنویس‌ها و تنظیمات فنی</p>
        <div class="settings-hero__facts">
          <span><BaseIcon name="category" />{{ toPersianDigits(groups.length) }} بخش</span>
          <span><BaseIcon name="setting-2" />{{ toPersianDigits(settingFields.length) }} گزینه قابل مدیریت</span>
          <span><BaseIcon :name="canEdit ? 'shield-tick' : 'eye'" />{{ canRead ? (canEdit ? 'مشاهده و ویرایش' : 'فقط مشاهده') : 'فقط ثبت مقدار' }}</span>
        </div>
      </div>
      <BaseIcon
        name="setting-2"
        class="settings-hero__art"
      />
    </BaseCard>

    <div
      ref="tablist"
      class="base-card settings-tabs"
      role="tablist"
      aria-label="بخش‌های تنظیمات"
    >
      <button
        v-for="tab in tabs"
        :id="`settings-tab-${tab.id}`"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.id"
        aria-controls="settings-panel"
        :tabindex="activeTab === tab.id ? 0 : -1"
        :class="{ 'is-active': activeTab === tab.id }"
        @click="selectTab(tab.id)"
        @keydown="handleTabKeydown($event, tab.id)"
      >
        <BaseIcon :name="tab.icon" />{{ tab.title }}<span
          v-if="groupDraftCount(tab)"
          class="settings-tabs__dot"
          aria-label="دارای تغییر ذخیره‌نشده"
        />
      </button>
    </div>

    <div class="settings-toolbar">
      <BaseListingSearch
        v-if="canUseGeneral && !automationTab"
        :model-value="search"
        label="جست‌وجو در تنظیمات"
        @search="search = $event"
      />
      <p
        v-if="dirtyCount"
        class="settings-toolbar__draft"
        role="status"
      >
        <span />{{ toPersianDigits(dirtyCount) }} تغییر ذخیره‌نشده<small>با جابه‌جایی بین بخش‌ها حفظ می‌شود</small>
      </p>
      <p
        v-else-if="!automationTab && canUseGeneral"
        class="settings-toolbar__hint"
      >
        <BaseIcon name="info-circle" />هر گزینه را جداگانه ذخیره کنید.
      </p>
    </div>

    <div class="settings-layout">
      <section
        id="settings-panel"
        class="base-card settings-main-card"
        role="tabpanel"
        :aria-labelledby="`settings-tab-${activeTab}`"
      >
        <header class="settings-main-card__header">
          <span class="settings-section-icon"><BaseIcon :name="search ? 'search-normal' : activeGroup?.icon || 'category'" /></span>
          <div>
            <h3
              ref="heading"
              tabindex="-1"
            >
              {{ panelTitle }}
            </h3><p v-if="panelDescription">
              {{ panelDescription }}
            </p>
          </div>
          <BaseRefreshButton
            v-if="canRead && visibleFields.length"
            :loading="loading"
            :disabled="busy"
            label="دریافت دوباره گزینه‌های بدون تغییر"
            @click="refresh"
          />
        </header>
        <PostSeoSettings
          v-if="canReadSeo"
          v-show="!search && activeTab === 'post-seo'"
          @dirty="seoDirty = $event"
          @busy="seoBusy = $event"
        />
        <PostSeoSettings
          v-if="canReadContent"
          v-show="!search && activeTab === 'post-content'"
          content
          @dirty="contentDirty = $event"
          @busy="contentBusy = $event"
        />
        <div
          v-if="!search && activeTab === 'overview'"
          class="settings-category-grid"
        >
          <button
            v-for="(group, index) in groups"
            :key="group.id"
            type="button"
            class="settings-category-card"
            :class="`settings-tone-${['blue', 'green', 'purple', 'cyan', 'orange', 'blue'][index % 6]}`"
            @click="selectTab(group.id, true)"
          >
            <span class="settings-category-card__top"><span class="settings-category-card__icon"><BaseIcon :name="group.icon" /></span><BaseIcon
              class="settings-category-card__arrow"
              name="arrow-left-01"
            /></span>
            <strong>{{ group.title }}</strong><span class="settings-category-card__description">{{ group.description }}</span>
            <span class="settings-category-card__footer"><span>{{ automationGroups.includes(group) ? 'OpenAI' : `${toPersianDigits(group.fields.length)} گزینه` }}</span><span
              v-if="groupDraftCount(group)"
              class="settings-category-card__draft"
            >{{ toPersianDigits(groupDraftCount(group)) }} تغییر ذخیره‌نشده</span><span v-else>مشاهده تنظیمات</span></span>
          </button>
        </div>
        <BaseEmptyState
          v-else-if="!visibleFields.length && !automationTab"
          title="تنظیمی پیدا نشد"
          description="واژه دیگری را جست‌وجو کنید یا جست‌وجو را پاک کنید."
          filtered
          compact
        />
        <template v-else-if="visibleFields.length">
          <section
            v-for="section in sections"
            :key="section.title"
            class="settings-fields-section"
            :aria-label="section.title"
          >
            <header
              v-if="sections.length > 1"
              class="settings-fields-section__heading"
            >
              <h4>{{ section.title }}</h4>
            </header>
            <SettingEditor
              v-for="field in section.fields"
              :key="field.key"
              :field="field"
              :state="states[field.key]"
              :editable="canEdit"
              @edit="edit(field.key, $event)"
              @word-input="edit(field.key, states[field.key].input, $event)"
              @add-word="addWord(field.key)"
              @reset="reset(field.key)"
              @save="save(field.key)"
              @retry="load(field.key, true)"
            />
          </section>
        </template>
      </section>

      <aside
        class="settings-aside"
        aria-label="راهنمای تنظیمات"
      >
        <BaseCard class="settings-guide-card">
          <div class="settings-aside__heading">
            <BaseIcon name="info-circle" /><h3>{{ activeGroup && !search ? 'راهنمای این بخش' : 'پیش از ذخیره' }}</h3>
          </div>
          <p class="settings-guide-copy">
            {{ activeGroup && !search ? activeGroup.note : 'هر گزینه مستقل ذخیره می‌شود. پیش‌نویس‌ها هنگام جابه‌جایی بین بخش‌ها باقی می‌مانند و با بستن صفحه از بین می‌روند.' }}
          </p>
        </BaseCard>
        <BaseCard
          v-if="visibleFields.length"
          class="settings-status-card"
        >
          <div class="settings-aside__heading">
            <BaseIcon name="setting-2" /><h3>وضعیت این بخش</h3>
          </div>
          <dl>
            <div v-if="canRead">
              <dt>گزینه‌های دریافت‌شده</dt><dd>{{ toPersianDigits(loadedCount) }} از {{ toPersianDigits(visibleFields.length) }}</dd>
            </div><div v-if="canRead">
              <dt>نیازمند تلاش دوباره</dt><dd>{{ toPersianDigits(failedCount) }}</dd>
            </div><div><dt>دسترسی شما</dt><dd>{{ canRead ? (canEdit ? 'مشاهده و ویرایش' : 'فقط مشاهده') : 'فقط ثبت مقدار' }}</dd></div>
          </dl>
        </BaseCard>
        <BaseButton
          v-if="search"
          variant="secondary"
          @click="search = ''"
        >
          پاک کردن جست‌وجو
        </BaseButton>
      </aside>
    </div>
    <BaseConfirmDialog
      :open="leaveOpen"
      title="تغییرات ذخیره‌نشده"
      description="با خروج از صفحه، تغییرات ذخیره‌نشده از بین می‌روند. از صفحه خارج می‌شوید؟"
      confirm-label="خروج از صفحه"
      cancel-label="ادامه ویرایش"
      @confirm="resolveLeave(true)"
      @cancel="resolveLeave(false)"
    />
  </div>
</template>
