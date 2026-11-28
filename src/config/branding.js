import { validContentImageUrl } from '../utils/contentImage.js'

export function createBranding(env = {}) {
  const asset = (value, fallback = '') => {
    const url = typeof value === 'string' ? value.trim() : ''
    return validContentImageUrl(url) ? url : fallback
  }
  return Object.freeze({
    siteName: typeof env.VITE_SITE_NAME === 'string' && env.VITE_SITE_NAME.trim() ? env.VITE_SITE_NAME.trim() : 'ساب‌دون',
    logoUrl: asset(env.VITE_BRAND_LOGO_URL),
    faviconUrl: asset(env.VITE_BRAND_FAVICON_URL, '/favicon.svg'),
  })
}

export const branding = createBranding(import.meta.env)

export function brandedTitle(title = 'پنل مدیریت', brand = branding) {
  return `${title} | ${brand.siteName}`
}

export function brandedDescription(description = 'پنل مدیریت', brand = branding) {
  return `${description} | ${brand.siteName}`
}

export function applyBrandFavicon(document, brand = branding) {
  const icon = document.querySelector('link[rel="icon"]')
  if (!icon) return
  icon.setAttribute('href', brand.faviconUrl)
  // Custom icons may be SVG, PNG or ICO; let the browser infer the MIME type.
  icon.removeAttribute('type')
}
