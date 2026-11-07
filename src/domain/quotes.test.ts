import { describe, expect, it } from 'vitest'
import { quotes } from '../content/quotes'
import { pickQuote, type QuoteHistory } from './quotes'

describe('pickQuote', () => {
  const list = ['a', 'b', 'c', 'd'].map((text) => ({ text }))
  const days = Array.from({ length: 12 }, (_, i) => `2026-10-${String(i + 1).padStart(2, '0')}`)
  const run = (dates: string[], quotes = list, start?: QuoteHistory) => {
    let history = start
    return dates.map((date) => {
      const picked = pickQuote(date, quotes, history)
      history = picked.history
      return picked.quote.text
    })
  }

  it('keeps the same quote all day', () => {
    const first = pickQuote('2026-10-01', list, undefined)
    expect(pickQuote('2026-10-01', list, first.history).quote).toBe(first.quote)
  })

  it('shows every quote once before any repeats, then starts a new round', () => {
    const shown = run(days)
    for (const round of [shown.slice(0, 4), shown.slice(4, 8), shown.slice(8, 12)]) {
      expect(new Set(round).size).toBe(4)
    }
    // A new round never opens with the quote just shown.
    expect(shown[4]).not.toBe(shown[3])
    expect(shown[8]).not.toBe(shown[7])
  })

  it('picks at random, not in list order', () => {
    const orders = new Set(Array.from({ length: 20 }, () => run(days.slice(0, 4)).join('')))
    expect(orders.size).toBeGreaterThan(1)
  })

  it('works new quotes into the current round and forgets removed ones', () => {
    const history = { date: '2026-10-01', current: 'gone', seen: ['a', 'b', 'gone'] }
    const next = run(days.slice(1, 4), [...list, { text: 'e' }], history)
    expect(next.sort()).toEqual(['c', 'd', 'e'])
  })

  it('copes with a single quote', () => {
    expect(run(days.slice(0, 3), [{ text: 'only' }])).toEqual(['only', 'only', 'only'])
  })

  it('rejects an empty list', () => {
    expect(() => pickQuote('2026-10-01', [], undefined)).toThrow()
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
