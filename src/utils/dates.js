import { toPersianDigits } from './digits.js'
import { gregorianToPersian } from './persianDateTime.js'

const pad = value => String(value).padStart(2, '0')
function dateText({ year, month, day }) { return `${String(year).padStart(4, '0')}/${pad(month)}/${pad(day)}` }
const tehranClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Tehran', calendar: 'gregory', numberingSystem: 'latn',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function formatApiDateTime(value) {
  if (!value) return 'ثبت نشده'
  const text = String(value).trim()
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(text)
  const calendarDate = gregorianToPersian(text.slice(0, 10))
  if (!calendarDate) return 'تاریخ نامعتبر'
  if (dateOnly) return toPersianDigits(dateText(calendarDate))
  // Offset-bearing timestamps are instants; offset-free civil values are already Tehran wall time.
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?$/.test(text)) return 'تاریخ نامعتبر'
  const time = text.slice(11, 16)
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || (text[16] === ':' && Number(text.slice(17, 19)) > 59)) return 'تاریخ نامعتبر'
  const iso = text.replace(' ', 'T')
  if (!/(?:Z|[+-]\d{2}:\d{2})$/.test(iso)) return toPersianDigits(`${dateText(calendarDate)} ${time}`)
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return 'تاریخ نامعتبر'
  const parts = Object.fromEntries(tehranClock.formatToParts(date).map(part => [part.type, part.value]))
  const day = gregorianToPersian(`${parts.year}-${parts.month}-${parts.day}`)
  return day ? toPersianDigits(`${dateText(day)} ${pad(parts.hour)}:${pad(parts.minute)}`) : 'تاریخ نامعتبر'
}

export function formatApiTime(value) {
  const formatted = formatApiDateTime(value)
  return formatted.match(/([۰-۹]{2}:[۰-۹]{2})$/)?.[1] ?? formatted
}
