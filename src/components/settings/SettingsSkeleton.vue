<script setup>
import BaseCard from '../base/BaseCard.vue'
import BaseSkeleton from '../base/BaseSkeleton.vue'
import { settingGroups } from '../../config/settings.js'
</script>

<template>
  <div
    class="settings-loading"
    aria-busy="true"
  >
    <p
      class="sr-only"
      role="status"
    >
      در حال بارگذاری تنظیمات…
    </p>
    <BaseCard class="settings-loading__hero">
      <BaseSkeleton style="width: 110px; height: 14px" /><BaseSkeleton style="width: 220px; height: 30px; margin-top: 20px" /><BaseSkeleton style="width: 75%; height: 14px; margin-top: 18px" /><BaseSkeleton style="width: 200px; height: 28px; margin-top: 25px" />
    </BaseCard>
    <BaseCard class="settings-loading__tabs">
      <BaseSkeleton
        v-for="item in settingGroups.length + 1"
        :key="item"
        style="width: 110px; height: 40px; flex-shrink: 0"
      />
    </BaseCard>
    <div class="settings-loading__layout">
      <BaseCard class="settings-loading__main">
        <BaseSkeleton style="width: 180px; height: 24px" /><BaseSkeleton style="width: 70%; height: 14px; margin-top: 14px" /><div class="settings-loading__grid">
          <BaseSkeleton
            v-for="group in settingGroups"
            :key="group.id"
            style="height: 178px; border-radius: 17px"
          />
        </div>
      </BaseCard>
      <BaseCard class="settings-loading__side">
        <BaseSkeleton style="width: 45px; height: 45px; border-radius: 14px" /><BaseSkeleton
          v-for="item in 5"
          :key="item"
          style="height: 14px; margin-top: 26px"
        />
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.settings-loading { display: grid; gap: 18px; }
.settings-loading__hero { min-height: 222px; padding: 30px; }
.settings-loading__tabs { display: flex; gap: 10px; padding: 10px; overflow: hidden; min-height: 64px; }
.settings-loading__layout { display: grid; grid-template-columns: minmax(0, 1fr) 280px; align-items: start; gap: 18px; }
.settings-loading__main, .settings-loading__side { padding: 26px; }
.settings-loading__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 24px; }
@media (max-width: 1100px) { .settings-loading__layout { grid-template-columns: 1fr; } }
@media (max-width: 600px) { .settings-loading__grid { grid-template-columns: 1fr; } .settings-loading__hero { min-height: 265px; padding: 23px; } .settings-loading__main { padding: 20px; } }
</style>
