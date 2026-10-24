import { describe, expect, it } from 'vitest'
import { suggestNextSet } from './prefill'

const last = [
  { weightKg: 60, reps: 10 },
  { weightKg: 70, reps: 8 },
  { weightKg: 80, reps: 6 },
]

describe('suggestNextSet', () => {
  it('starts from last time’s first set', () => {
    expect(suggestNextSet(last, [])).toEqual({ weightKg: 60, reps: 10 })
  })

  it('then repeats the set just logged, not last time’s set in that position', () => {
    expect(suggestNextSet(last, [{ weightKg: 62.5, reps: 10 }])).toEqual({
      weightKg: 62.5,
      reps: 10,
    })
    const current = [...last, { weightKg: 82.5, reps: 5 }]
    expect(suggestNextSet(last, current)).toEqual({ weightKg: 82.5, reps: 5 })
  })

  it('prefers the set just logged over the workout target', () => {
    expect(suggestNextSet([], [{ weightKg: 40, reps: 6 }], { repMin: 8 })).toEqual({
      weightKg: 40,
      reps: 6,
    })
  })

  it('repeats the latest set when there is no history', () => {
    expect(suggestNextSet([], [{ reps: 12 }])).toEqual({ reps: 12 })
  })

  it('falls back to the workout target, then to nothing', () => {
    expect(suggestNextSet([], [], { repMin: 8 })).toEqual({ reps: 8 })
    expect(suggestNextSet([], [], { targetSec: 60 })).toEqual({ durationSec: 60 })
    expect(suggestNextSet([], [])).toEqual({})
  })

  it('copies only measured values', () => {
    const withExtras = [{ weightKg: 50, reps: 5, id: 'x', sessionId: 'y' }]
    expect(suggestNextSet(withExtras, [])).toEqual({ weightKg: 50, reps: 5 })
  })
})
