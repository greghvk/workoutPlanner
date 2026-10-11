import { dayNumberOf } from './dates'
import type { LocalDate } from './model'

export type WeightPoint = { date: LocalDate; weightKg: number }
export type AveragedPoint = WeightPoint & { averageKg: number }

/**
 * For each logged day, the mean of all entries in the `windowDays` calendar days ending on it.
 * The window is time-based: a gap in logging shrinks the sample, it never reaches further back.
 * Returns points sorted by date.
 */
export function trailingAverage(points: readonly WeightPoint[], windowDays = 7): AveragedPoint[] {
  if (windowDays < 1) throw new Error('windowDays must be at least 1')
  const sorted = [...points]
    .map((p) => ({ ...p, day: dayNumberOf(p.date) }))
    .sort((a, b) => a.day - b.day)

  const result: AveragedPoint[] = []
  let start = 0
  let sum = 0
  for (let end = 0; end < sorted.length; end++) {
    sum += sorted[end].weightKg
    while (sorted[start].day <= sorted[end].day - windowDays) {
      sum -= sorted[start].weightKg
      start++
    }
    const { date, weightKg } = sorted[end]
    result.push({ date, weightKg, averageKg: sum / (end - start + 1) })
  }
  return result
}
