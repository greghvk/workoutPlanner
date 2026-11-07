import type { LocalDate } from './model'

export type Quote = {
  text: string
  author: string
  /** Book, film or speech the quote comes from, when known. */
  source?: string
  /** The deadpan gym punchline shown under the quote. */
  twist: string
}

/**
 * What has been shown on this device: today's quote, and every quote shown in the current round.
 * Quotes are identified by their text, so adding or removing quotes keeps the history valid.
 */
export type QuoteHistory = { date: LocalDate; current: string; seen: string[] }

/**
 * The quote for `today`: the one already picked today, otherwise a random quote not yet shown
 * this round. Once all have been shown a new round starts, never opening with yesterday's quote.
 * Returns the history to store for next time.
 */
export function pickQuote<T extends { text: string }>(
  today: LocalDate,
  quotes: readonly T[],
  history: QuoteHistory | undefined,
  random: () => number = Math.random,
): { quote: T; history: QuoteHistory } {
  if (quotes.length === 0) throw new Error('pickQuote needs at least one quote')
  if (history?.date === today) {
    const current = quotes.find((q) => q.text === history.current)
    if (current) return { quote: current, history }
  }
  const texts = new Set(quotes.map((q) => q.text))
  let seen = (history?.seen ?? []).filter((text) => texts.has(text))
  let candidates = quotes.filter((q) => !seen.includes(q.text))
  if (candidates.length === 0) {
    seen = []
    candidates = quotes.filter((q) => q.text !== history?.current)
    if (candidates.length === 0) candidates = [...quotes]
  }
  const quote =
    candidates[Math.min(Math.floor(random() * candidates.length), candidates.length - 1)]
  return { quote, history: { date: today, current: quote.text, seen: [...seen, quote.text] } }
}

export function isQuoteHistory(value: unknown): value is QuoteHistory {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.date === 'string' &&
    typeof v.current === 'string' &&
    Array.isArray(v.seen) &&
    v.seen.every((s) => typeof s === 'string')
  )
}
