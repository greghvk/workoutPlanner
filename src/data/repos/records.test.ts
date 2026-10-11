import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetDatabase } from '../testing'
import { createExercise } from './exercises'
import { listPersonalRecords } from './records'
import { addExerciseToSession, finishSession, startSession } from './sessions'
import { addSet } from './sets'

beforeEach(async () => {
  await resetDatabase()
  vi.useFakeTimers({ toFake: ['Date'] })
})
afterEach(() => {
  vi.useRealTimers()
})

describe('listPersonalRecords', () => {
  it('collects records across exercises, oldest first', async () => {
    const bench = await createExercise({ name: 'Bench', type: 'weight_reps' })
    const plank = await createExercise({ name: 'Plank', type: 'time' })
    const day = async (d: number, benchKg: number, plankSec: number) => {
      vi.setSystemTime(new Date(2026, 9, d, 18))
      const s = await startSession()
      await addExerciseToSession(s.id, bench.id)
      await addExerciseToSession(s.id, plank.id)
      await addSet(s.id, bench.id, { weightKg: benchKg, reps: 5 })
      await addSet(s.id, plank.id, { durationSec: plankSec })
      await finishSession(s.id)
    }
    await day(1, 80, 60)
    await day(3, 85, 50)
    await day(5, 85, 90)

    const records = await listPersonalRecords()
    expect(records.map((r) => [r.exercise.name, r.session.date, r.kinds])).toEqual([
      ['Bench', '2026-10-03', ['e1rm', 'reps-at-weight']],
      ['Plank', '2026-10-05', ['duration']],
    ])
  })
})
