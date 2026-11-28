<script setup>
import BaseCard from '../components/base/BaseCard.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
</script>

<template>
  <BaseCard class="access-denied-page">
    <span
      class="access-denied-icon"
      aria-hidden="true"
    ><BaseIcon name="lock" /></span>
    <h2>دسترسی به این بخش مجاز نیست</h2>
    <p>حساب مدیر شما مجوز لازم برای مشاهدهٔ این صفحه را ندارد.</p>
    <RouterLink to="/">
      بازگشت به پیشخوان
    </RouterLink>
  </BaseCard>
</template>

<style scoped>
.access-denied-page { min-height: 420px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 28px; text-align: center; }
.access-denied-icon { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 20px; background: var(--primary-light); color: var(--primary); }
.access-denied-icon :deep(.iconsax-icon) { width: 28px; height: 28px; }
h2 { color: var(--text); font-size: 19px; font-weight: 800; }
p { color: var(--muted); font-size: 12px; line-height: 1.9; }
a { margin-top: 8px; padding: 10px 15px; border-radius: 12px; background: var(--primary); color: #fff; font-size: 12px; }
</style>
