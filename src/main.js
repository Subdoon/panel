import { createApp } from 'vue'
import Particles from '@tsparticles/vue3'
import { loadSlim } from '@tsparticles/slim'
import './styles/main.css'
import App from './App.vue'
import router from './router/index.js'
import { installRippleEffect } from './services/ripple.js'
import { tooltipDirective } from './services/tooltip.js'
import { hasAdminSession, refreshAdminProfile } from './services/adminSession.js'
import { applyBrandFavicon } from './config/branding.js'

applyBrandFavicon(document)
installRippleEffect()

const app = createApp(App)
  .use(router)
  .use(Particles, { init: async engine => loadSlim(engine) })
  .directive('tooltip', tooltipDirective)

app.mount('#app')

window.addEventListener('subdoon-admin-session-ended', () => {
  if (router.currentRoute.value.name !== 'admin-login') {
    router.replace({ name: 'admin-login', query: { redirect: router.currentRoute.value.fullPath, reason: 'expired' } })
  }
})

async function checkOpenSession() {
  if (document.visibilityState === 'hidden' || router.currentRoute.value.name === 'admin-login') return
  if (!hasAdminSession()) return
  const returnPath = router.currentRoute.value.fullPath
  try {
    await refreshAdminProfile()
  } catch (error) {
    if (router.currentRoute.value.name === 'admin-login') return
    const reason = error?.status === 401 ? 'expired' : error?.status === 403 ? 'forbidden' : 'unavailable'
    router.replace({ name: 'admin-login', query: { redirect: returnPath, reason } })
  }
}

window.addEventListener('focus', checkOpenSession)
document.addEventListener('visibilitychange', checkOpenSession)
