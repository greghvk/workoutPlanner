import type { LocalDate } from './model'

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Days since 1970-01-01 for the calendar date `date` falls on in local time.
 * Built from the local year/month/day, so daylight-saving shifts never skip or repeat a day.
 */
export function localDayNumber(date: Date): number {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY)
}

/** The 'YYYY-MM-DD' date for a day number from `localDayNumber`. */
export function fromDayNumber(dayNumber: number): LocalDate {
  return toLocalDate(new Date(1970, 0, 1 + dayNumber))
}

/** The local calendar date of `date` (default: now) as 'YYYY-MM-DD'. */
export function toLocalDate(date: Date = new Date()): LocalDate {
  const y = String(date.getFullYear()).padStart(4, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

export function isLocalDate(value: string): value is LocalDate {
  const match = LOCAL_DATE.exec(value)
  if (!match) return false
  const [, y, m, d] = match.map(Number)
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
}

/** Local midnight at the start of `day`. */
export function parseLocalDate(day: LocalDate): Date {
  if (!isLocalDate(day)) throw new Error(`Not a valid date: ${day}`)
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Day number (see `localDayNumber`) of a 'YYYY-MM-DD' date. */
export function dayNumberOf(day: LocalDate): number {
  return localDayNumber(parseLocalDate(day))
}

export function addDays(day: LocalDate, days: number): LocalDate {
  const date = parseLocalDate(day)
  date.setDate(date.getDate() + days)
  return toLocalDate(date)
}

/** Monday to Sunday of the week containing `day`. */
export function weekOf(day: LocalDate): LocalDate[] {
  const mondayOffset = (parseLocalDate(day).getDay() + 6) % 7
  const monday = addDays(day, -mondayOffset)
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}
