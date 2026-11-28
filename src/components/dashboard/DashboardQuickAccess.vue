<script setup>
import { computed } from 'vue'
import icons from '../base/iconsax.js'
import BaseCard from '../base/BaseCard.vue'
import BaseIcon from '../base/BaseIcon.vue'
import { navigationSections } from '../../config/navigation.js'
import { adminPermissions } from '../../services/adminSession.js'
import { buildSidebarSections } from '../../utils/sidebarNavigation.js'

const items = computed(() => [
  ...buildSidebarSections(navigationSections, adminPermissions.value).flatMap(section => section.items).filter(item => item.path !== '/'),
  { path: '/admin/profile', label: 'پروفایل من', icon: 'user' },
])
</script>

<template>
  <BaseCard class="dashboard-quick-access">
    <div class="card-heading">
      <h2>دسترسی سریع</h2>
    </div>
    <div class="quick-access-grid">
      <RouterLink
        v-for="item in items"
        :key="item.path"
        :to="item.path"
        class="quick-access-link"
      >
        <BaseIcon :name="icons[`${item.icon}-bulk`] ? `${item.icon}-bulk` : item.icon" />
        <span class="quick-access-label">{{ item.label }}</span>
        <BaseIcon
          name="arrow-left-01"
          class="quick-access-arrow"
        />
      </RouterLink>
    </div>
  </BaseCard>
</template>

<style scoped>
.quick-access-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 10px; padding: 0 22px 22px; }
.quick-access-link { display: flex; align-items: center; gap: 10px; min-width: 0; min-height: 58px; padding: 12px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface-soft); color: var(--text-secondary); text-decoration: none; font-size: 11px; line-height: 1.9; transition: border-color .18s, background .18s; }
.quick-access-link:hover { border-color: var(--primary); background: var(--primary-light); color: var(--primary); }
.quick-access-link > .iconsax-icon { flex: none; width: 21px; height: 21px; color: var(--primary); }
.quick-access-label { flex: 1; min-width: 0; }
.quick-access-link > .quick-access-arrow { width: 15px; height: 15px; color: var(--muted); }
@media (max-width: 700px) { .quick-access-grid { padding-inline: 16px; } }
@media (prefers-reduced-motion: reduce) { .quick-access-link { transition: none; } }
</style>
