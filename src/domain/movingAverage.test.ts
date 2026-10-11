import { describe, expect, it } from 'vitest'
import { trailingAverage } from './movingAverage'

describe('trailingAverage', () => {
  it('averages the last 7 calendar days for each logged day', () => {
    const points = [
      { date: '2026-10-01', weightKg: 80 },
      { date: '2026-10-02', weightKg: 81 },
      { date: '2026-10-07', weightKg: 79 }, // window 10-01..10-07: all three
      { date: '2026-10-08', weightKg: 78 }, // window 10-02..10-08: drops 10-01
    ]
    expect(trailingAverage(points).map((p) => p.averageKg)).toEqual([
      80,
      80.5,
      80,
      (81 + 79 + 78) / 3,
    ])
  })

  it('does not reach back past the window when days are missing', () => {
    const points = [
      { date: '2026-10-01', weightKg: 90 },
      { date: '2026-10-20', weightKg: 80 },
    ]
    expect(trailingAverage(points)[1].averageKg).toBe(80)
  })

  it('sorts input and keeps the daily value alongside the average', () => {
    const result = trailingAverage([
      { date: '2026-10-03', weightKg: 82 },
      { date: '2026-10-01', weightKg: 80 },
    ])
    expect(result).toEqual([
      { date: '2026-10-01', weightKg: 80, averageKg: 80 },
      { date: '2026-10-03', weightKg: 82, averageKg: 81 },
    ])
  })

  it('handles empty input and a 1-day window', () => {
    expect(trailingAverage([])).toEqual([])
    const points = [
      { date: '2026-10-01', weightKg: 80 },
      { date: '2026-10-02', weightKg: 82 },
    ]
    expect(trailingAverage(points, 1).map((p) => p.averageKg)).toEqual([80, 82])
    expect(() => trailingAverage(points, 0)).toThrow()
  })
})
