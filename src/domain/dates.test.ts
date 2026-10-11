import { describe, expect, it } from 'vitest'
import {
  addDays,
  dayNumberOf,
  fromDayNumber,
  isLocalDate,
  localDayNumber,
  parseLocalDate,
  toLocalDate,
  weekOf,
} from './dates'

describe('localDayNumber', () => {
  it('counts calendar days from the epoch', () => {
    expect(localDayNumber(new Date(1970, 0, 1))).toBe(0)
    expect(localDayNumber(new Date(1970, 0, 2, 23, 59))).toBe(1)
  })

  it('advances by exactly one across a daylight-saving change', () => {
    for (let day = 1; day < 366; day++) {
      const a = new Date(2026, 0, day, 12)
      const b = new Date(2026, 0, day + 1, 12)
      expect(localDayNumber(b) - localDayNumber(a)).toBe(1)
    }
  })
})

describe('local dates', () => {
  it('formats and parses in local time', () => {
    expect(toLocalDate(new Date(2026, 9, 11, 23, 59))).toBe('2026-10-11')
    expect(toLocalDate(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05')
    expect(parseLocalDate('2026-10-11').getHours()).toBe(0)
    expect(dayNumberOf('1970-01-02')).toBe(1)
    expect(fromDayNumber(dayNumberOf('2026-10-11'))).toBe('2026-10-11')
    expect(fromDayNumber(dayNumberOf('2026-03-29'))).toBe('2026-03-29')
  })

  it('validates dates', () => {
    expect(isLocalDate('2026-02-28')).toBe(true)
    expect(isLocalDate('2026-02-29')).toBe(false)
    expect(isLocalDate('2028-02-29')).toBe(true)
    expect(isLocalDate('2026-13-01')).toBe(false)
    expect(isLocalDate('26-1-1')).toBe(false)
    expect(() => parseLocalDate('nope')).toThrow()
  })

  it('adds days across month, year and daylight-saving boundaries', () => {
    expect(addDays('2026-10-31', 1)).toBe('2026-11-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    let day = '2026-01-01'
    for (let i = 0; i < 365; i++) day = addDays(day, 1)
    expect(day).toBe('2027-01-01')
  })

  it('returns Monday to Sunday for the week containing a day', () => {
    const week = [
      '2026-10-05',
      '2026-10-06',
      '2026-10-07',
      '2026-10-08',
      '2026-10-09',
      '2026-10-10',
      '2026-10-11',
    ]
    expect(weekOf('2026-10-11')).toEqual(week) // Sunday
    expect(weekOf('2026-10-05')).toEqual(week) // Monday
    expect(weekOf('2026-10-08')).toEqual(week)
  })
})
