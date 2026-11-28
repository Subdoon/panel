import { parsePickerValue } from './persianDateTime.js'

const tehranClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Tehran', calendar: 'gregory', numberingSystem: 'latn',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
export function tehranDateToPicker(value) {
  if (!value) return ''
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(value)) return value.replace(' ', 'T').slice(0, 16)
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  const p = Object.fromEntries(tehranClock.formatToParts(date).map(part => [part.type, part.value]))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}
export function tehranDateToApi(value) {
  if (!value) return null
  if (!parsePickerValue(value, 'datetime')) throw new Error('تاریخ و ساعت معتبر نیست.')
  // Resolve Tehran civil time explicitly; never use the browser's local time zone.
  const target = Date.parse(`${value}:00Z`)
  let instant = target
  for (let i = 0; i < 4; i++) {
    const civil = tehranDateToPicker(new Date(instant).toISOString())
    const delta = target - Date.parse(`${civil}:00Z`)
    if (!delta) return new Date(instant).toISOString()
    instant += delta
  }
  throw new Error('این ساعت در منطقهٔ زمانی تهران معتبر نیست.')
}
