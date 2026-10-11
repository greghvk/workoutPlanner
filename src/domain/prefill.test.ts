import { describe, expect, it } from 'vitest'
import { suggestNextSet } from './prefill'

const last = [
  { weightKg: 60, reps: 10 },
  { weightKg: 70, reps: 8 },
  { weightKg: 80, reps: 6 },
]

describe('suggestNextSet', () => {
  it('matches the set in the same position last time', () => {
    expect(suggestNextSet(last, [])).toEqual({ weightKg: 60, reps: 10 })
    expect(suggestNextSet(last, [{ weightKg: 62.5, reps: 10 }])).toEqual({ weightKg: 70, reps: 8 })
  })

  it('repeats the latest set once past last time’s sets', () => {
    const current = [...last, { weightKg: 82.5, reps: 5 }]
    expect(suggestNextSet(last, current)).toEqual({ weightKg: 82.5, reps: 5 })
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
