import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExerciseType } from '../../domain/model'
import { resetDatabase } from '../testing'
import { createExercise } from './exercises'
import { addExerciseToSession, finishSession, startSession } from './sessions'
import {
  addSet,
  deleteSet,
  exerciseHistory,
  lastSetLoggedAt,
  previousPerformance,
  updateSet,
} from './sets'

beforeEach(resetDatabase)
afterEach(() => {
  vi.useRealTimers()
})

async function sessionWith(type: ExerciseType) {
  const exercise = await createExercise({ name: type, type })
  const session = await startSession()
  await addExerciseToSession(session.id, exercise.id)
  return { exercise, session }
}

describe('sets', () => {
  it('numbers sets per exercise and keeps only the fields the type uses', async () => {
    const { exercise, session } = await sessionWith('time')
    const first = await addSet(session.id, exercise.id, { durationSec: 30, reps: 5, weightKg: 9 })
    const second = await addSet(session.id, exercise.id, { durationSec: 45 })
    expect(first).toMatchObject({ order: 1, durationSec: 30 })
    expect(first.reps).toBeUndefined()
    expect(first.weightKg).toBeUndefined()
    expect(second.order).toBe(2)
  })

  it('validates values for each type', async () => {
    const lift = await sessionWith('weight_reps')
    await expect(addSet(lift.session.id, lift.exercise.id, { reps: 5 })).rejects.toThrow(
      'weight and reps',
    )
    await expect(
      addSet(lift.session.id, lift.exercise.id, { reps: 2.5, weightKg: 50 }),
    ).rejects.toThrow('Reps')
    await expect(
      addSet(lift.session.id, lift.exercise.id, { reps: 5, weightKg: -1 }),
    ).rejects.toThrow('Weight')
    const set = await addSet(lift.session.id, lift.exercise.id, { reps: 5, weightKg: 61.254 })
    expect(set.weightKg).toBe(61.25)
  })

  it('treats added weight as optional for bodyweight exercises', async () => {
    await finishSession((await sessionWith('weight_reps')).session.id) // discarded, empty
    const { exercise, session } = await sessionWith('bodyweight_reps')
    expect((await addSet(session.id, exercise.id, { reps: 10, weightKg: 0 })).weightKg).toBe(
      undefined,
    )
    expect((await addSet(session.id, exercise.id, { reps: 6, weightKg: 10 })).weightKg).toBe(10)
  })

  it('requires the exercise to be part of the session', async () => {
    const { session } = await sessionWith('time')
    const other = await createExercise({ name: 'Other', type: 'time' })
    await expect(addSet(session.id, other.id, { durationSec: 5 })).rejects.toThrow(
      'Add the exercise',
    )
  })

  it('updates and deletes sets', async () => {
    const { exercise, session } = await sessionWith('weight_reps')
    const set = await addSet(session.id, exercise.id, { reps: 5, weightKg: 50 })
    const updated = await updateSet(set.id, { reps: 6, weightKg: 52.5 })
    expect(updated).toMatchObject({ id: set.id, order: 1, reps: 6, weightKg: 52.5 })
    await deleteSet(set.id)
    expect(await exerciseHistory(exercise.id)).toEqual([])
  })

  it('keeps a trimmed note on a set, and edits or clears it', async () => {
    const { exercise, session } = await sessionWith('weight_reps')
    const plain = await addSet(session.id, exercise.id, { reps: 5, weightKg: 50, note: '   ' })
    expect(plain).not.toHaveProperty('note')
    const set = await addSet(session.id, exercise.id, { reps: 5, weightKg: 50, note: ' paused ' })
    expect(set.note).toBe('paused')

    expect((await updateSet(set.id, { reps: 5, weightKg: 50, note: 'grindy' })).note).toBe('grindy')
    // Editing the values without a note clears it, since the editor always sends the full set.
    const cleared = await updateSet(set.id, { reps: 6, weightKg: 50 })
    expect(cleared).not.toHaveProperty('note')
    expect(cleared.reps).toBe(6)
  })

  it('knows when the latest remaining set was logged', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(1_000_000)
    const { exercise, session } = await sessionWith('time')
    expect(await lastSetLoggedAt(session.id)).toBeUndefined()
    await addSet(session.id, exercise.id, { durationSec: 30 })
    vi.setSystemTime(1_090_000)
    const second = await addSet(session.id, exercise.id, { durationSec: 30 })
    expect(await lastSetLoggedAt(session.id)).toBe(1_090_000)

    // Editing doesn't restart the clock; deleting the latest set falls back to the one before.
    vi.setSystemTime(1_200_000)
    await updateSet(second.id, { durationSec: 40 })
    expect(await lastSetLoggedAt(session.id)).toBe(1_090_000)
    await deleteSet(second.id)
    expect(await lastSetLoggedAt(session.id)).toBe(1_000_000)
  })
})

describe('exercise history', () => {
  async function logDay(exerciseId: string, day: number, reps: number[]) {
    vi.setSystemTime(new Date(2026, 9, day, 18))
    const session = await startSession()
    await addExerciseToSession(session.id, exerciseId)
    for (const r of reps) await addSet(session.id, exerciseId, { reps: r, weightKg: 50 })
    await finishSession(session.id)
    return session
  }

  it('orders by session start, not by when sets were entered', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const e = await createExercise({ name: 'Squat', type: 'weight_reps' })
    // Logged out of date order, so the result can only be right if it is sorted.
    const byDay = new Map<number, string>()
    for (const day of [8, 1, 15, 3, 11]) byDay.set(day, (await logDay(e.id, day, [day])).id)
    // Back-fill a set into an older session afterwards.
    vi.setSystemTime(new Date(2026, 9, 20))
    await addSet(byDay.get(1)!, e.id, { reps: 2, weightKg: 50 })

    const history = await exerciseHistory(e.id)
    expect(history.map((h) => h.session.id)).toEqual([1, 3, 8, 11, 15].map((d) => byDay.get(d)))
    expect(history[0].sets.map((s) => s.reps)).toEqual([1, 2])
  })

  it('returns recent previous sessions, newest first, excluding the current one', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const e = await createExercise({ name: 'Squat', type: 'weight_reps' })
    const days = [1, 3, 5, 7]
    const sessions = []
    for (const d of days) sessions.push(await logDay(e.id, d, [d]))

    vi.setSystemTime(new Date(2026, 9, 9))
    const current = await startSession()
    await addExerciseToSession(current.id, e.id)
    await addSet(current.id, e.id, { reps: 9, weightKg: 50 })

    const previous = await previousPerformance(e.id, { beforeSessionId: current.id })
    expect(previous.map((p) => p.sets[0].reps)).toEqual([7, 5, 3])

    // Viewed from an older session, only sessions before it count.
    const fromOld = await previousPerformance(e.id, { beforeSessionId: sessions[2].id, limit: 5 })
    expect(fromOld.map((p) => p.sets[0].reps)).toEqual([3, 1])
  })
})
