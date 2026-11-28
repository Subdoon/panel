export function slugFromTitle(title, maxLength = 180) {
  const slug = title.trim().normalize('NFKC').toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
  return [...slug].slice(0, maxLength).join('').replace(/-$/g, '')
}
