import { formatApiDateTime } from './dates.js'

// Query-builder timestamps (blocked_until and oldest_due) use Laravel's UTC database clock.
export function subSourceInstant(value) {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d+)?$/.test(value)
    ? `${value.replace(' ', 'T')}Z` : value
}
export function formatSubSourceTime(value) { return formatApiDateTime(subSourceInstant(value)) }
