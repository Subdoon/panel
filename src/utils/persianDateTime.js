// Calendar conversion uses the same Intl Persian calendar in both directions.
// UTC is only an arithmetic anchor here: civil values never undergo timezone conversion.
const dayMs = 86400000
const persianCalendar = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' })
const persianDisplayDate = new Intl.DateTimeFormat('fa-IR', { calendar: 'persian', numberingSystem: 'arabext', timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' })
export const persianMonths = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']
export const persianWeekdays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']
export const persianDigits = value => String(value).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)])
export const latinDigits = value => String(value).replace(/[۰-۹٠-٩]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.includes(digit) ? '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) : '٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
export const padDatePart = value => String(value).padStart(2, '0')

function dateAtUtc(year, month, day) {
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  date.setUTCHours(0, 0, 0, 0)
  return date
}
export function parseGregorianDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = dateAtUtc(year, month, day)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null
}
function partsFromDate(date) {
  const parts = Object.fromEntries(persianCalendar.formatToParts(date).map(part => [part.type, part.value]))
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) }
}
export function gregorianToPersian(value) {
  const date = parseGregorianDate(value)
  return date ? partsFromDate(date) : null
}
// This helper treats date-only strings as civil calendar dates. It is not the
// timestamp display formatter; formatApiDateTime converts instants to Tehran.
export function formatPersianDate(value) {
  if (typeof value !== 'string' || !parseGregorianDate(value.slice(0, 10))) return '—'
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? '—' : persianDisplayDate.format(date)
}
export function persianToGregorian(year, month, day) {
  if (![year, month, day].every(Number.isInteger) || year < 1 || year > 3000 || month < 1 || month > 12 || day < 1 || day > 31) return null
  // Search at most two Gregorian years, rather than maintaining a second leap-year algorithm.
  let low = Math.floor(dateAtUtc(year + 621, 1, 1).valueOf() / dayMs)
  let high = Math.floor(dateAtUtc(year + 622, 12, 31).valueOf() / dayMs)
  const target = year * 10000 + month * 100 + day
  while (low <= high) {
    const middle = Math.floor((low + high) / 2)
    const date = new Date(middle * dayMs)
    const parts = partsFromDate(date)
    const current = parts.year * 10000 + parts.month * 100 + parts.day
    if (current === target) return date.toISOString().slice(0, 10)
    if (current < target) low = middle + 1
    else high = middle - 1
  }
  return null
}
export function persianMonthLength(year, month) {
  if (!persianToGregorian(year, month, 1)) return 0
  if (month <= 6) return 31
  if (month <= 11) return 30
  return persianToGregorian(year, 12, 30) ? 30 : 29
}
export function addGregorianDays(value, count) {
  const date = parseGregorianDate(value)
  return date && Number.isInteger(count) ? new Date(date.valueOf() + count * dayMs).toISOString().slice(0, 10) : null
}
export function persianMonthGrid(year, month) {
  const first = persianToGregorian(year, month, 1)
  if (!first) return []
  const offset = (parseGregorianDate(first).getUTCDay() + 1) % 7
  return Array.from({ length: 42 }, (_, index) => {
    const value = addGregorianDays(first, index - offset)
    const parts = gregorianToPersian(value)
    return { value, ...parts, currentMonth: parts.year === year && parts.month === month }
  })
}
export function parsePickerValue(value, mode = 'date') {
  if (typeof value !== 'string' || !value) return null
  if (mode === 'date') return parseGregorianDate(value) ? { date: value, time: '' } : null
  const time = mode === 'datetime' ? value.slice(11) : value
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return null
  if (mode === 'time') return { date: '', time }
  if (mode !== 'datetime' || value[10] !== 'T' || !parseGregorianDate(value.slice(0, 10))) return null
  return { date: value.slice(0, 10), time }
}
export function composePickerValue(date, time, mode) {
  const value = mode === 'date' ? date : mode === 'time' ? time : `${date}T${time}`
  return parsePickerValue(value, mode) ? value : null
}
export function isPickerValueAllowed(value, mode, min = '', max = '') {
  if (!parsePickerValue(value, mode)) return false
  if ((min && !parsePickerValue(min, mode)) || (max && !parsePickerValue(max, mode))) return false
  return (!min || value >= min) && (!max || value <= max)
}
export function formatPersianPickerValue(value, mode = 'date') {
  const parts = parsePickerValue(value, mode)
  if (!parts) return ''
  if (mode === 'time') return persianDigits(parts.time)
  const date = gregorianToPersian(parts.date)
  const label = `${persianDigits(date.day)} ${persianMonths[date.month - 1]} ${persianDigits(date.year)}`
  return mode === 'datetime' ? `${label}، ${persianDigits(parts.time)}` : label
}
export function currentCivilParts(timeZone = 'Asia/Tehran', now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-GB', { calendar: 'gregory', numberingSystem: 'latn', timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const parts = Object.fromEntries(formatter.formatToParts(now).map(part => [part.type, part.value]))
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` }
}
