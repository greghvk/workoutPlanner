import { quotes as allQuotes } from '../../content/quotes'
import type { LocalDate } from '../../domain/model'
import { isQuoteHistory, pickQuote, type Quote } from '../../domain/quotes'
import { db } from '../db'

const HISTORY_KEY = 'quoteHistory'

/**
 * Today's quote, picked once a day and remembered on this device (not part of backups), so
 * every quote comes up once, in random order, before any repeats.
 */
export async function quoteOfTheDay(
  today: LocalDate,
  quotes: readonly Quote[] = allQuotes,
): Promise<Quote> {
  return db.transaction('rw', db.meta, async () => {
    const stored = (await db.meta.get(HISTORY_KEY))?.value
    const previous = isQuoteHistory(stored) ? stored : undefined
    const { quote, history } = pickQuote(today, quotes, previous)
    if (history !== previous) await db.meta.put({ key: HISTORY_KEY, value: history })
    return quote
  })
}
