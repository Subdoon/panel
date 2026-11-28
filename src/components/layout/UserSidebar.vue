<script setup>
import { computed, ref, useId, watch } from 'vue'
import { useRoute } from 'vue-router'
import { navigationSections } from '../../config/navigation.js'
import { adminPermissions, adminProfile } from '../../services/adminSession.js'
import { buildSidebarSections, filterSidebarSections, isNavigationActive } from '../../utils/sidebarNavigation.js'
import BrandLogo from '../base/BrandLogo.vue'
import BaseIcon from '../base/BaseIcon.vue'

defineEmits(['navigate'])
const route = useRoute()
const id = useId()
const expandedGroup = ref(null)
const searchExpandedGroups = ref([])
const search = ref('')
const searchInput = ref(null)
const isSearching = computed(() => Boolean(search.value.trim()))
const adminName = computed(() => adminProfile.value?.name || 'مدیر سامانه')
const adminPhone = computed(() => adminProfile.value?.email || 'حساب مدیریت')
const visibleSections = computed(() => buildSidebarSections(navigationSections, adminPermissions.value))
const filteredSections = computed(() => filterSidebarSections(visibleSections.value, search.value))
const activeGroup = computed(() => visibleSections.value.find(section => section.label
  && section.items.some(entry => isActive(entry.path)))?.key || null)

function isActive(path) {
  return isNavigationActive(route.path, path)
}

function isExpanded(key) {
  return isSearching.value ? searchExpandedGroups.value.includes(key) : expandedGroup.value === key
}

function toggleGroup(key) {
  if (isSearching.value) {
    searchExpandedGroups.value = isExpanded(key)
      ? searchExpandedGroups.value.filter(group => group !== key)
      : [...searchExpandedGroups.value, key]
  } else {
    expandedGroup.value = expandedGroup.value === key ? null : key
  }
}

function clearSearch() {
  search.value = ''
  searchInput.value?.focus()
}

function handleSearchEscape(event) {
  if (!search.value) return
  event.preventDefault()
  event.stopPropagation()
  clearSearch()
}

watch(filteredSections, sections => {
  searchExpandedGroups.value = sections.map(section => section.key)
})

watch([() => route.path, activeGroup], () => {
  expandedGroup.value = activeGroup.value
}, { immediate: true })
</script>

<template>
  <RouterLink
    to="/"
    class="sidebar-brand"
    aria-label="پیشخوان ساب‌دون"
    @click="$emit('navigate')"
  >
    <BrandLogo />
  </RouterLink>
  <div
    class="nav-search"
    role="search"
    aria-label="جستجوی منو"
  >
    <BaseIcon name="search-normal" />
    <label
      :for="`${id}-search`"
      class="sr-only"
    >جستجو در منو</label>
    <input
      :id="`${id}-search`"
      ref="searchInput"
      v-model="search"
      type="search"
      placeholder="جستجو در منو…"
      autocomplete="off"
      :aria-controls="`${id}-navigation`"
      @keydown.esc="handleSearchEscape"
    />
    <button
      v-if="search"
      type="button"
      aria-label="پاک کردن جستجوی منو"
      @click="clearSearch"
    >
      <BaseIcon name="close-circle" />
    </button>
  </div>
  <nav
    :id="`${id}-navigation`"
    aria-label="منوی اصلی"
    class="navigation"
  >
    <div
      v-for="section in filteredSections"
      :key="section.key"
      class="nav-section"
      :class="{ 'has-active-page': activeGroup === section.key }"
    >
      <template v-if="!section.label">
        <RouterLink
          v-for="entry in section.items"
          :key="entry.path"
          :to="entry.path"
          class="nav-link nav-link--direct"
          :class="{ 'is-active': isActive(entry.path) }"
          :aria-current="isActive(entry.path) ? 'page' : undefined"
          @click="$emit('navigate')"
        >
          <BaseIcon :name="`${entry.icon}-bulk`" />
          <span>{{ entry.label }}</span>
        </RouterLink>
      </template>
      <template v-else>
        <button
          :id="`${id}-${section.key}-trigger`"
          type="button"
          class="nav-group-trigger"
          :aria-expanded="isExpanded(section.key)"
          :aria-controls="`${id}-${section.key}-links`"
          @click="toggleGroup(section.key)"
        >
          <BaseIcon :name="`${section.icon}-bulk`" />
          <span>{{ section.label }}</span>
          <span
            v-if="activeGroup === section.key"
            class="nav-active-dot"
            aria-hidden="true"
          />
          <BaseIcon
            name="arrow-down-02-broken"
            class="nav-group-chevron"
          />
        </button>
        <div
          :id="`${id}-${section.key}-links`"
          class="nav-group-panel"
          :class="{ 'is-expanded': isExpanded(section.key) }"
          :inert="!isExpanded(section.key)"
          :aria-hidden="!isExpanded(section.key)"
          :aria-labelledby="`${id}-${section.key}-trigger`"
        >
          <div class="nav-group-inner">
            <div class="nav-section-links">
              <RouterLink
                v-for="entry in section.items"
                :key="entry.path"
                :to="entry.path"
                class="nav-link nav-link--child"
                :class="{ 'is-active': isActive(entry.path) }"
                :aria-current="isActive(entry.path) ? 'page' : undefined"
                @click="$emit('navigate')"
              >
                <BaseIcon
                  v-if="isSearching"
                  :name="entry.meta?.catalog ? `${entry.icon}-bulk` : `${entry.icon}-broken`"
                />
                <span class="nav-entry-label">{{ entry.label }}</span>
              </RouterLink>
            </div>
          </div>
        </div>
      </template>
    </div>
    <p
      v-if="!filteredSections.length && isSearching"
      class="nav-search-empty"
      role="status"
    >
      گزینه‌ای پیدا نشد.
    </p>
  </nav>
  <RouterLink
    to="/admin/profile"
    class="sidebar-profile"
    aria-label="نمایش پروفایل مدیر"
    @click="$emit('navigate')"
  >
    <span
      class="sidebar-profile-avatar"
      aria-hidden="true"
    >{{ adminName.slice(0, 1) }}</span>
    <span class="sidebar-profile-copy">
      <strong>{{ adminName }}</strong>
      <small dir="ltr">{{ adminPhone }}</small>
    </span>
    <BaseIcon
      class="sidebar-profile-arrow"
      name="arrow-left-01"
    />
  </RouterLink>
</template>

<style scoped>
.sidebar-brand { display: grid; place-items: center; min-height: 56px; padding-top: 12px; }
.sidebar-brand :deep(img) { max-height: 42px; max-width: 145px; }
.nav-search { display: flex; flex-shrink: 0; align-items: center; gap: 8px; min-height: 40px; margin: 18px 2px 0; padding-inline: 11px 5px; border: 1px solid transparent; border-radius: 10px; background: var(--surface-soft); color: var(--muted); }
.nav-search:focus-within { border-color: var(--control-focus-border); box-shadow: var(--control-focus-shadow); }
.nav-search > .iconsax-icon { width: 17px; height: 17px; }
.nav-search input { width: 100%; min-width: 0; padding: 9px 0; border: 0; background: transparent; color: var(--text); font: inherit; font-size: 11px; }
.nav-search input::placeholder { color: var(--muted); }
.nav-search input:focus-visible { outline: 0; box-shadow: none; }
.nav-search input::-webkit-search-cancel-button { -webkit-appearance: none; }
.nav-search button { display: grid; flex-shrink: 0; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 7px; background: transparent; color: var(--muted); }
.nav-search button:hover { background: var(--border); color: var(--text); }
.nav-search button .iconsax-icon { width: 16px; height: 16px; }
.nav-search-empty { padding: 20px 12px; color: var(--text-secondary); text-align: center; font-size: 11px; }
.navigation { gap: 5px; margin-top: 10px; padding: 2px; }
.nav-section:has(.nav-link--direct) { margin-bottom: 10px; }
.nav-link, .nav-group-trigger { min-height: 46px; padding: 10px 12px; gap: 12px; border-radius: 12px; font-size: 12px; line-height: 1.8; }
.nav-link > .iconsax-icon, .nav-group-trigger > .iconsax-icon { width: 21px; height: 21px; }
.nav-link.is-active { border-radius: 12px; background: var(--primary-light); color: var(--primary); box-shadow: none; font-weight: 700; }
.nav-group-trigger { display: flex; align-items: center; width: 100%; border: 0; background: transparent; color: var(--text-secondary); font-family: inherit; text-align: start; transition: color .18s, background .18s; }
.nav-group-trigger:hover { background: var(--surface-soft); color: var(--text); }
.has-active-page > .nav-group-trigger { color: var(--primary); }
.nav-group-trigger > span:nth-child(2) { flex: 1; }
.nav-group-trigger > .nav-group-chevron { width: 15px; height: 15px; color: var(--muted); transition: transform .24s ease; }
.nav-group-trigger[aria-expanded='true'] > .nav-group-chevron { transform: rotate(180deg); }
.nav-active-dot { width: 5px; height: 5px; flex-shrink: 0; border-radius: 50%; background: var(--primary); }
.nav-group-panel { display: grid; grid-template-rows: 0fr; visibility: hidden; opacity: 0; transition: grid-template-rows .24s ease, opacity .18s ease, visibility .24s; }
.nav-group-panel.is-expanded { grid-template-rows: 1fr; visibility: visible; opacity: 1; }
.nav-group-inner { min-height: 0; overflow: clip; }
.nav-section-links { display: flex; flex-direction: column; gap: 2px; margin-block: 3px 6px; margin-inline: 22px 2px; padding-inline-start: 12px; border-inline-start: 1px solid var(--control-border); }
.nav-link--child { min-height: 42px; padding: 9px 12px; gap: 9px; font-size: 11px; }
.nav-link--child > .iconsax-icon { width: 17px; height: 17px; }
.nav-entry-label, .nav-link--direct > span:nth-child(2) { flex: 1; }
.nav-counters-error { display: flex; flex-wrap: wrap; gap: 4px 8px; padding: 8px 12px; font-size: 10px; color: var(--text-secondary); }
.nav-counters-error button { border: 0; padding: 2px; background: transparent; color: var(--primary); font: inherit; cursor: pointer; }
.nav-counters-error button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.nav-link:focus-visible, .nav-group-trigger:focus-visible, .sidebar-profile:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
.sidebar-profile { min-height: 64px; margin-top: 16px; padding: 10px; border-color: transparent; border-radius: 14px; }
.sidebar-profile-avatar { width: 36px; height: 36px; border-radius: 12px; font-size: 12px; }
@media (prefers-reduced-motion: reduce) {
  .nav-group-panel, .nav-group-trigger, .nav-group-chevron, .nav-link, .sidebar-profile, .sidebar-profile-arrow { transition: none; }
}
</style>
