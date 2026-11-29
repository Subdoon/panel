<script setup>
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BrandLogo from '../components/base/BrandLogo.vue'
import BaseIcon from '../components/base/BaseIcon.vue'
import { toast } from '../services/toast.js'
import { startAdminLogin } from '../services/adminAuth.js'
import { activateAdminSession, hasAdminSession, logoutAdmin, refreshAdminProfile } from '../services/adminSession.js'
import { safeAdminRedirect } from '../utils/adminRouteAccess.js'
import { usePageLoading } from '../composables/usePageLoading.js'

const route = useRoute()
const router = useRouter()
const form = useTemplateRef('loginForm')
const email = ref('')
const password = ref('')
const pending = ref(false)
usePageLoading(pending)
const showPassword = ref(false)
const error = ref('')
const fieldErrors = ref({})
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const pageNotice = computed(() => {
  if (route.query.reason === 'expired') return 'نشست مدیریت پایان یافته است. دوباره وارد شوید.'
  if (route.query.reason === 'forbidden') return 'حساب شما مجوز بررسی پروفایل مدیریت را ندارد. با مدیر سامانه تماس بگیرید.'
  if (route.query.reason === 'unavailable') return 'اعتبارسنجی نشست ممکن نشد. اتصال به سرور را بررسی و دوباره تلاش کنید.'
  return ''
})
const particleOptions = {
  fullScreen: { enable: false },
  fpsLimit: 45,
  interactivity: { events: { onHover: { enable: true, mode: 'grab' } }, modes: { grab: { distance: 145, links: { opacity: 0.28 } } } },
  particles: {
    color: { value: ['#ffffff', '#8fb3ff', '#6ee7f2'] },
    links: { color: '#a9c5ff', distance: 142, enable: true, opacity: 0.16, width: 1 },
    move: { enable: true, outModes: { default: 'bounce' }, random: true, speed: 0.55 },
    number: { density: { enable: true, area: 900 }, value: 58 },
    opacity: { value: { min: 0.22, max: 0.55 } },
    shape: { type: 'circle' },
    size: { value: { min: 1, max: 3 } },
  },
}

async function enterPanel() {
  await refreshAdminProfile()
  await router.replace(safeAdminRedirect(route.query.redirect))
  toast.success('با موفقیت وارد پنل شدید.')
}
async function focusInvalidField() {
  await nextTick()
  form.value?.querySelector('input[aria-invalid="true"]')?.focus()
}
function showError(cause) {
  fieldErrors.value = cause.errors || {}
  if (fieldErrors.value.email?.length || fieldErrors.value.password?.length) {
    focusInvalidField()
    return
  }
  if (cause.status === 429) {
    error.value = cause.retryAfter
      ? `تعداد تلاش‌ها بیش از حد مجاز است. پس از ${cause.retryAfter.toLocaleString('fa-IR')} ثانیه دوباره تلاش کنید.`
      : 'تعداد تلاش‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.'
    return
  }
  error.value = cause.message || 'درخواست انجام نشد. دوباره تلاش کنید.'
}
async function submitCredentials() {
  if (pending.value) return
  fieldErrors.value = {}
  error.value = ''
  email.value = email.value.trim()
  if (!email.value || form.value.elements.email.validity.typeMismatch) fieldErrors.value.email = ['ایمیل معتبر وارد کنید.']
  if (!password.value) fieldErrors.value.password = ['رمز عبور را وارد کنید.']
  if (Object.keys(fieldErrors.value).length) return focusInvalidField()
  pending.value = true
  try {
    // Replacing accounts locally never reuses the previous account's permissions.
    const result = await startAdminLogin({ email: email.value, password: password.value })
    activateAdminSession(result)
    password.value = ''
    await enterPanel()
  } catch (cause) {
    showError(cause)
  } finally { pending.value = false }
}
async function retrySession() {
  if (pending.value) return
  pending.value = true
  error.value = ''
  try { await enterPanel() } catch (cause) { showError(cause) } finally { pending.value = false }
}
async function restartLogin() {
  if (pending.value) return
  pending.value = true
  try {
    await logoutAdmin()
    error.value = ''
    fieldErrors.value = {}
  } catch (cause) { showError(cause) } finally { pending.value = false }
}
</script>

<template>
  <main class="admin-login-page">
    <a
      class="skip-link"
      href="#admin-email"
    >رفتن به فرم ورود</a>
    <vue-particles
      v-if="!reducedMotion"
      id="admin-login-particles"
      class="auth-particles"
      :options="particleOptions"
      aria-hidden="true"
    />
    <div
      class="auth-orb auth-orb--one"
      aria-hidden="true"
    />
    <div
      class="auth-orb auth-orb--two"
      aria-hidden="true"
    />
    <section class="auth-form-panel">
      <div
        id="admin-login-form"
        class="auth-form-card"
      >
        <BrandLogo class="auth-login-logo" />

        <header class="auth-form-heading">
          <h1 id="login-heading">
            ورود به پنل مدیریت
          </h1>
        </header>
        <form
          ref="loginForm"
          aria-labelledby="login-heading"
          :aria-busy="pending"
          novalidate
          @submit.prevent="submitCredentials"
        >
          <div class="auth-field">
            <label for="admin-email">ایمیل</label>
            <div
              class="auth-input-wrap"
              :class="{ invalid: fieldErrors.email }"
            >
              <BaseIcon name="user" />
              <input
                id="admin-email"
                v-model="email"
                name="email"
                type="email"
                inputmode="email"
                autocomplete="username"
                required
                dir="ltr"
                placeholder="admin@example.com"
                :aria-invalid="Boolean(fieldErrors.email)"
                :aria-describedby="fieldErrors.email ? 'email-error' : undefined"
                @input="delete fieldErrors.email"
              />
            </div>
            <p
              v-if="fieldErrors.email"
              id="email-error"
              class="auth-field-error"
            >
              {{ fieldErrors.email[0] }}
            </p>
          </div>
          <div class="auth-field">
            <label for="admin-password">رمز عبور</label>
            <div
              class="auth-input-wrap"
              :class="{ invalid: fieldErrors.password }"
            >
              <BaseIcon name="lock" />
              <input
                id="admin-password"
                v-model="password"
                name="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
                dir="ltr"
                placeholder="رمز عبور حساب مدیر"
                :aria-invalid="Boolean(fieldErrors.password)"
                :aria-describedby="fieldErrors.password ? 'password-error' : undefined"
                @input="delete fieldErrors.password"
              />
              <button
                class="auth-input-action"
                type="button"
                :aria-label="showPassword ? 'پنهان‌کردن رمز عبور' : 'نمایش رمز عبور'"
                aria-controls="admin-password"
                @click="showPassword = !showPassword"
              >
                {{ showPassword ? 'پنهان' : 'نمایش' }}
              </button>
            </div>
            <p
              v-if="fieldErrors.password"
              id="password-error"
              class="auth-field-error"
            >
              {{ fieldErrors.password[0] }}
            </p>
          </div>
          <p
            v-if="error || pageNotice"
            class="auth-alert auth-alert--error"
            role="alert"
          >
            {{ error || pageNotice }}
          </p>
          <button
            class="auth-submit"
            type="submit"
            :disabled="pending"
          >
            <span
              v-if="pending"
              class="auth-spinner"
              aria-hidden="true"
            />
            {{ pending ? 'در حال بررسی…' : 'ورود به پنل' }} <BaseIcon
              v-if="!pending"
              name="arrow-left-01"
            />
          </button>
        </form>
        <button
          v-if="hasAdminSession()"
          class="auth-back"
          type="button"
          :disabled="pending"
          @click="retrySession"
        >
          تلاش دوباره برای بررسی نشست
        </button>

        <button
          v-if="hasAdminSession()"
          class="auth-back"
          type="button"
          :disabled="pending"
          @click="restartLogin"
        >
          ورود با حساب دیگر
        </button>
      </div>
    </section>
  </main>
</template>

<style scoped>
@media (prefers-reduced-motion: reduce) { :deep(.auth-particles) { display: none; } }
</style>
