import { localDayNumber } from './dates'

export type Quote = {
  text: string
  author: string
  /** Book, film or speech the quote comes from, when known. */
  source?: string
  /** The deadpan gym punchline shown under the quote. */
  twist: string
}

/** The same quote all day, a different one the next day, cycling through the list. */
export function quoteForDate<T>(date: Date, quotes: readonly T[]): T {
  if (quotes.length === 0) throw new Error('quoteForDate needs at least one quote')
  const n = quotes.length
  return quotes[((localDayNumber(date) % n) + n) % n]
}
