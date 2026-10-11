import { describe, expect, it } from 'vitest'
import { dayNumberOf } from '../../domain/dates'
import { chartPoints } from './weightView'

const entries = [
  { date: '2026-08-01', weightKg: 90, updatedAt: 0 },
  { date: '2026-10-05', weightKg: 84, updatedAt: 0 },
  { date: '2026-10-11', weightKg: 82, updatedAt: 0 },
]

describe('chartPoints', () => {
  it('cuts to the range after averaging', () => {
    const daily = chartPoints(entries, 'daily', '1m', '2026-10-11')
    expect(daily).toEqual([
      { x: dayNumberOf('2026-10-05'), y: 84 },
      { x: dayNumberOf('2026-10-11'), y: 82 },
    ])
    const average = chartPoints(entries, 'average', '1m', '2026-10-11')
    expect(average.map((p) => p.y)).toEqual([84, 83])
  })

  it('shows everything for "all"', () => {
    expect(chartPoints(entries, 'daily', 'all', '2026-10-11')).toHaveLength(3)
  })
})
