const collator = new Intl.Collator('fa', { numeric: true, sensitivity: 'base' })
const normalize = value => String(value ?? '').trim().toLocaleLowerCase('fa-IR').replaceAll('ي', 'ی').replaceAll('ك', 'ک')

export function sortCatalogRows(rows, { sort_by: key, sort_direction }) {
  const direction = sort_direction === 'desc' ? -1 : 1
  return [...rows].sort((a, b) => {
    if (key === 'post_count') {
      const left = BigInt(a[key]), right = BigInt(b[key])
      return (left < right ? -1 : left > right ? 1 : 0) * direction
    }
    if (key === 'created_at' || key === 'updated_at') return ((Date.parse(a[key]) || 0) - (Date.parse(b[key]) || 0)) * direction
    return collator.compare(a[key] ?? '', b[key] ?? '') * direction
  })
}

export function visibleCatalogRows(rows, local, sort) {
  const filters = Object.entries(local).filter(([, value]) => value)
  const result = rows.filter(row => filters.every(([key, value]) => key === 'cast_type'
    ? row.cast_type === value
    : normalize(row[key]).includes(normalize(value))))
  return sortCatalogRows(result, sort)
}
