import { describe, expect, it } from 'vitest'
import { estimatedOneRepMax, findPersonalRecords, sessionBest } from './records'
import type { SetValues } from './model'

let nextId = 0
function sessions(...list: SetValues[][]) {
  return list.map((sets, i) => ({
    sessionId: `s${i}`,
    sets: sets.map((set) => ({ id: `set${nextId++}`, ...set })),
  }))
}
const set = (weightKg: number, reps: number): SetValues => ({ weightKg, reps })

describe('estimatedOneRepMax', () => {
  it('uses Epley, with a single rep at face value', () => {
    expect(estimatedOneRepMax(100, 1)).toBe(100)
    expect(estimatedOneRepMax(100, 10)).toBeCloseTo(133.33, 2)
    expect(estimatedOneRepMax(100, 0)).toBe(0)
  })
})

describe('findPersonalRecords', () => {
  it('finds nothing in the first session', () => {
    expect(findPersonalRecords('weight_reps', sessions([set(60, 10), set(100, 5)]))).toEqual([])
  })

  it('flags a heavier set at the same reps as both kinds of PR', () => {
    const prs = findPersonalRecords('weight_reps', sessions([set(100, 5)], [set(102.5, 5)]))
    expect(prs).toHaveLength(1)
    expect(prs[0].sessionId).toBe('s1')
    expect(prs[0].kinds).toEqual(['e1rm', 'reps-at-weight'])
  })

  it('flags more reps at a lighter weight than ever done for that many reps', () => {
    // 80 × 12 was never matched (100 × 5 has fewer reps), but its e1RM (112) is below 116.7.
    const prs = findPersonalRecords('weight_reps', sessions([set(100, 5)], [set(80, 12)]))
    expect(prs.map((p) => p.kinds)).toEqual([['reps-at-weight']])
  })

  it('does not flag a repeat or anything matched before', () => {
    const prs = findPersonalRecords(
      'weight_reps',
      sessions([set(100, 5), set(90, 8)], [set(100, 5), set(90, 7), set(95, 5)]),
    )
    expect(prs).toEqual([])
  })

  it('compares with earlier sets in the same session', () => {
    const prs = findPersonalRecords(
      'weight_reps',
      sessions([set(100, 5)], [set(105, 5), set(105, 5), set(110, 5)]),
    )
    expect(prs.map((p) => p.set.weightKg)).toEqual([105, 110])
  })

  it('ignores incomplete sets', () => {
    const prs = findPersonalRecords(
      'weight_reps',
      sessions([{ reps: 5 }], [{ weightKg: 100 }], [set(50, 5)]),
    )
    expect(prs).toEqual([])
  })

  it('uses reps at the same or higher added weight for bodyweight exercises', () => {
    const prs = findPersonalRecords(
      'bodyweight_reps',
      sessions(
        [{ reps: 10 }],
        [{ reps: 11 }, { reps: 6, weightKg: 10 }],
        [{ reps: 6, weightKg: 5 }],
      ),
    )
    expect(prs.map((p) => p.kinds)).toEqual([['reps-at-weight'], ['reps-at-weight']])
    expect(prs.map((p) => p.set.reps)).toEqual([11, 6])
  })

  it('uses the longest hold for timed exercises', () => {
    const prs = findPersonalRecords(
      'time',
      sessions(
        [{ durationSec: 60 }],
        [{ durationSec: 60 }, { durationSec: 75 }],
        [{ durationSec: 70 }],
      ),
    )
    expect(prs.map((p) => [p.set.durationSec, p.kinds])).toEqual([[75, ['duration']]])
  })

  it('treats a session with only incomplete sets as no history', () => {
    const prs = findPersonalRecords(
      'time',
      sessions([{}], [{ durationSec: 30 }], [{ durationSec: 40 }]),
    )
    expect(prs.map((p) => p.set.durationSec)).toEqual([40])
  })
})

describe('sessionBest', () => {
  it('returns the headline number per exercise type', () => {
    expect(sessionBest('weight_reps', [set(100, 1), set(90, 10)])).toBeCloseTo(120)
    expect(sessionBest('bodyweight_reps', [{ reps: 8 }, { reps: 12, weightKg: 0 }])).toBe(12)
    expect(sessionBest('time', [{ durationSec: 45 }, { durationSec: 60 }])).toBe(60)
    expect(sessionBest('weight_reps', [{ reps: 5 }])).toBeUndefined()
  })
})
