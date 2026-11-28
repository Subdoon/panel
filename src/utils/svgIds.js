// Repeated inline SVGs must not resolve clip paths, masks, or gradients in another instance.
export function scopeSvgIds(svg, prefix) {
  const ids = new Map()
  const scoped = svg.replace(/\bid="([^"]+)"/g, (_, id) => {
    const scopedId = `${prefix}-${id}`
    ids.set(id, scopedId)
    return `id="${scopedId}"`
  })
  return scoped
    .replace(/url\(#([^)]+)\)/g, (reference, id) => ids.has(id) ? `url(#${ids.get(id)})` : reference)
    .replace(/\b((?:xlink:)?href)="#([^"]+)"/g, (reference, attribute, id) => ids.has(id) ? `${attribute}="#${ids.get(id)}"` : reference)
}
