import { dayNumberOf, parseLocalDate, toLocalDate } from '../domain/dates'
import type { ExerciseType, LocalDate, SetValues } from '../domain/model'

export const EXERCISE_TYPE_LABELS: Record<ExerciseType, string> = {
  weight_reps: 'Weight × reps',
  bodyweight_reps: 'Bodyweight × reps',
  time: 'Time',
}

/** 80 → "80", 82.5 → "82.5", 61.25 → "61.25" */
export function formatKg(kg: number): string {
  return String(Math.round(kg * 100) / 100)
}

/** 45 → "45s", 90 → "1:30", 3725 → "1:02:05" */
export function formatDuration(totalSec: number): string {
  if (totalSec < 60) return `${totalSec}s`
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m)
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`
}

/** A ticking clock: 7 → "0:07", 102 → "1:42", 3725 → "1:02:05" */
export function formatClock(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec))
  return sec < 60 ? `0:${String(sec).padStart(2, '0')}` : formatDuration(sec)
}

export function formatSet(type: ExerciseType, set: SetValues): string {
  switch (type) {
    case 'weight_reps':
      return `${formatKg(set.weightKg ?? 0)} kg × ${set.reps ?? 0}`
    case 'bodyweight_reps':
      return set.weightKg ? `+${formatKg(set.weightKg)} kg × ${set.reps}` : `${set.reps} reps`
    case 'time':
      return formatDuration(set.durationSec ?? 0)
  }
}

/** Unit for a session-best value as returned by `sessionBest`. */
export function formatBest(type: ExerciseType, value: number): string {
  switch (type) {
    case 'weight_reps':
      return `${formatKg(Math.round(value * 10) / 10)} kg`
    case 'bodyweight_reps':
      return `${value} reps`
    case 'time':
      return formatDuration(value)
  }
}

export const BEST_LABELS: Record<ExerciseType, string> = {
  weight_reps: 'Estimated 1-rep max',
  bodyweight_reps: 'Most reps in a set',
  time: 'Longest hold',
}

const shortDate = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})
const shortDateWithYear = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/** "Sun 11 Oct", or "11 Oct 2025" outside the current year. */
export function formatDay(day: LocalDate, today: LocalDate = toLocalDate()): string {
  const date = parseLocalDate(day)
  return day.slice(0, 4) === today.slice(0, 4)
    ? shortDate.format(date)
    : shortDateWithYear.format(date)
}

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

/**
 * A Monday-to-Sunday range: "5–11 Oct", "29 Sep – 5 Oct", with the year when it isn't this
 * year's ("22–28 Dec 2025").
 */
export function formatWeekRange(
  from: LocalDate,
  to: LocalDate,
  today: LocalDate = toLocalDate(),
): string {
  const [start, end] = [parseLocalDate(from), parseLocalDate(to)]
  const year = (date: Date, show: boolean) => (show ? ` ${date.getFullYear()}` : '')
  const endText = dayMonth.format(end) + year(end, to.slice(0, 4) !== today.slice(0, 4))
  if (from.slice(0, 7) === to.slice(0, 7)) return `${start.getDate()}–${endText}`
  return `${dayMonth.format(start)}${year(start, from.slice(0, 4) !== to.slice(0, 4))} – ${endText}`
}

/** "today", "yesterday", "3 days ago", then a date. */
export function formatRelativeDay(day: LocalDate, today: LocalDate = toLocalDate()): string {
  const diff = dayNumberOf(today) - dayNumberOf(day)
  if (diff === 0) return 'today'
  if (diff === 1) return 'yesterday'
  if (diff > 1 && diff < 7) return `${diff} days ago`
  return formatDay(day, today)
}

/** Minutes between two timestamps as "52 min" or "1 h 05 min". */
export function formatElapsed(fromMs: number, toMs: number): string {
  const minutes = Math.max(0, Math.floor((toMs - fromMs) / 60000))
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
}

/** Parses a number typed by the user, accepting a decimal comma. Blank → undefined. */
export function parseNumber(text: string): number | undefined {
  const cleaned = text.trim().replace(',', '.')
  if (cleaned === '') return undefined
  const value = Number(cleaned)
  return Number.isFinite(value) ? value : NaN
}
