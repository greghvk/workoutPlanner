import { addDays, dayNumberOf } from '../../domain/dates'
import type { LocalDate, WeightEntry } from '../../domain/model'
import { trailingAverage } from '../../domain/movingAverage'

export const MODES = ['daily', 'average'] as const
export type Mode = (typeof MODES)[number]
export const RANGES = ['1m', '3m', '1y', 'all'] as const
export type Range = (typeof RANGES)[number]

const RANGE_DAYS: Record<Exclude<Range, 'all'>, number> = { '1m': 30, '3m': 91, '1y': 365 }

/**
 * Chart points for the chosen mode and range. The average is computed over all entries before
 * cutting to the range, so the first points in range still average the days just before it.
 */
export function chartPoints(entries: WeightEntry[], mode: Mode, range: Range, today: LocalDate) {
  const averaged = trailingAverage(entries)
  const from = range === 'all' ? undefined : addDays(today, -RANGE_DAYS[range] + 1)
  return averaged
    .filter((p) => from === undefined || p.date >= from)
    .map((p) => ({ x: dayNumberOf(p.date), y: mode === 'average' ? p.averageKg : p.weightKg }))
}
