// Stored content must contain durable HTTP images, never executable or temporary URLs.
export function validContentImageUrl(value) {
  if (typeof value !== 'string' || !value || /[\s<>\\]/.test(value)) return false
  if ([...value].some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return false
  if (value.startsWith('/') && !value.startsWith('//')) return true
  try {
    const url = new URL(value)
    return /^https?:\/\//i.test(value) && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
  } catch { return false }
}
