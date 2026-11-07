import { describe, expect, it } from 'vitest'
import {
  formatClock,
  formatDay,
  formatDuration,
  formatElapsed,
  formatKg,
  formatRelativeDay,
  formatSet,
  formatWeekRange,
  parseNumber,
} from './format'

describe('format', () => {
  it('formats kilograms without trailing zeros', () => {
    expect(formatKg(80)).toBe('80')
    expect(formatKg(82.5)).toBe('82.5')
    expect(formatKg(61.254)).toBe('61.25')
  })

  it('formats durations', () => {
    expect(formatDuration(45)).toBe('45s')
    expect(formatDuration(90)).toBe('1:30')
    expect(formatDuration(3725)).toBe('1:02:05')
  })

  it('formats a ticking clock', () => {
    expect(formatClock(7)).toBe('0:07')
    expect(formatClock(102.9)).toBe('1:42')
    expect(formatClock(3725)).toBe('1:02:05')
    expect(formatClock(-3)).toBe('0:00')
  })

  it('formats sets by exercise type', () => {
    expect(formatSet('weight_reps', { weightKg: 80, reps: 6 })).toBe('80 kg × 6')
    expect(formatSet('bodyweight_reps', { reps: 12 })).toBe('12 reps')
    expect(formatSet('bodyweight_reps', { reps: 6, weightKg: 10 })).toBe('+10 kg × 6')
    expect(formatSet('time', { durationSec: 75 })).toBe('1:15')
  })

  it('formats days relative to today', () => {
    expect(formatRelativeDay('2026-10-11', '2026-10-11')).toBe('today')
    expect(formatRelativeDay('2026-10-10', '2026-10-11')).toBe('yesterday')
    expect(formatRelativeDay('2026-10-08', '2026-10-11')).toBe('3 days ago')
    expect(formatRelativeDay('2026-09-01', '2026-10-11')).toBe('Tue 1 Sept')
    expect(formatDay('2025-12-31', '2026-10-11')).toBe('31 Dec 2025')
  })

  it('formats elapsed time', () => {
    expect(formatElapsed(0, 52 * 60000)).toBe('52 min')
    expect(formatElapsed(0, 65 * 60000)).toBe('1 h 05 min')
  })

  it('parses typed numbers', () => {
    expect(parseNumber(' 82,5 ')).toBe(82.5)
    expect(parseNumber('')).toBeUndefined()
    expect(parseNumber('abc')).toBeNaN()
  })

  it('formats week ranges', () => {
    const today = '2026-10-08'
    expect(formatWeekRange('2026-10-05', '2026-10-11', today)).toBe('5–11 Oct')
    expect(formatWeekRange('2026-09-28', '2026-10-04', today)).toBe('28 Sept – 4 Oct')
    expect(formatWeekRange('2025-12-22', '2025-12-28', today)).toBe('22–28 Dec 2025')
    expect(formatWeekRange('2025-12-29', '2026-01-04', today)).toBe('29 Dec 2025 – 4 Jan')
  })
})
