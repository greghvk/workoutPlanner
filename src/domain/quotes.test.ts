import { describe, expect, it } from 'vitest'
import { quotes } from '../content/quotes'
import { localDayNumber } from './dates'
import { quoteForDate } from './quotes'

describe('localDayNumber', () => {
  it('counts calendar days from the epoch', () => {
    expect(localDayNumber(new Date(1970, 0, 1))).toBe(0)
    expect(localDayNumber(new Date(1970, 0, 2, 23, 59))).toBe(1)
  })

  it('advances by exactly one across a daylight-saving change', () => {
    // Covers both the spring and autumn transitions in most time zones that have them.
    for (let day = 1; day < 366; day++) {
      const a = new Date(2026, 0, day, 12)
      const b = new Date(2026, 0, day + 1, 12)
      expect(localDayNumber(b) - localDayNumber(a)).toBe(1)
    }
  })
})

describe('quoteForDate', () => {
  const list = ['a', 'b', 'c']

  it('returns the same quote all day', () => {
    expect(quoteForDate(new Date(2026, 9, 11, 0, 1), list)).toBe(
      quoteForDate(new Date(2026, 9, 11, 23, 59), list),
    )
  })

  it('moves to the next quote each day and wraps around', () => {
    const start = new Date(2026, 9, 11)
    const seen = [0, 1, 2, 3].map((i) => quoteForDate(new Date(2026, 9, 11 + i), list))
    expect(new Set(seen.slice(0, 3)).size).toBe(3)
    expect(seen[3]).toBe(quoteForDate(start, list))
  })

  it('works for dates before 1970', () => {
    expect(list).toContain(quoteForDate(new Date(1960, 0, 1), list))
  })

  it('rejects an empty list', () => {
    expect(() => quoteForDate(new Date(), [])).toThrow()
  })
})

describe('quotes content', () => {
  it('has no duplicate quotes', () => {
    expect(new Set(quotes.map((q) => q.text)).size).toBe(quotes.length)
  })

  it('gives every quote an author and a punchline', () => {
    for (const q of quotes) {
      expect(q.text.trim()).not.toBe('')
      expect(q.author.trim()).not.toBe('')
      expect(q.twist.trim()).not.toBe('')
    }
  })
})
