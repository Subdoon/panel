<script setup>
import { ref } from 'vue'
import { branding } from '../../config/branding.js'

const failed = ref(false)
</script>

<template>
  <div class="brand-logo">
    <img
      v-if="branding.logoUrl && !failed"
      :src="branding.logoUrl"
      :alt="`نشان ${branding.siteName}`"
      @error="failed = true"
    />
    <bdi
      v-else
      class="brand-logo-name"
    >{{ branding.siteName }}</bdi>
  </div>
</template>

<style scoped>
.brand-logo { display: grid; place-items: center; }
.brand-logo img { width: 100%; height: 100%; object-fit: contain; }
.brand-logo-name { max-width: 100%; color: var(--primary); font-size: 20px; font-weight: 800; text-align: center; overflow-wrap: anywhere; }
</style>
