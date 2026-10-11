import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetDatabase } from '../testing'
import { createExercise } from './exercises'
import {
  addExerciseToSession,
  deleteSession,
  finishSession,
  getActiveSession,
  getSessionWithSets,
  listSessions,
  listSessionsBetween,
  removeExerciseFromSession,
  reorderSessionExercises,
  setSessionNotes,
  startSession,
} from './sessions'
import { addSet } from './sets'
import { createWorkout } from './workouts'

beforeEach(resetDatabase)
afterEach(() => {
  vi.useRealTimers()
})

describe('sessions', () => {
  it('starts from a workout, copying its exercises and name', async () => {
    const a = await createExercise({ name: 'A', type: 'weight_reps' })
    const b = await createExercise({ name: 'B', type: 'time' })
    const w = await createWorkout({
      name: 'Day 1',
      items: [
        { exerciseId: b.id, sets: 1 },
        { exerciseId: a.id, sets: 3 },
      ],
    })
    const s = await startSession({ workoutId: w.id })
    expect(s.exerciseIds).toEqual([b.id, a.id])
    expect(s.workoutName).toBe('Day 1')
    expect((await getActiveSession())?.id).toBe(s.id)
  })

  it('allows only one active session', async () => {
    await startSession()
    await expect(startSession()).rejects.toThrow('Finish or discard')
  })

  it('records the local date it started on', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 9, 11, 23, 30))
    expect((await startSession()).date).toBe('2026-10-11')
  })

  it('discards a session finished with no sets, and keeps one with sets', async () => {
    const empty = await startSession()
    expect(await finishSession(empty.id)).toBe('discarded')
    expect(await getActiveSession()).toBeUndefined()

    const e = await createExercise({ name: 'A', type: 'time' })
    const s = await startSession()
    await addExerciseToSession(s.id, e.id)
    await addSet(s.id, e.id, { durationSec: 30 })
    expect(await finishSession(s.id)).toBe('finished')
    expect(await getActiveSession()).toBeUndefined()
    expect((await listSessions()).map((x) => x.id)).toEqual([s.id])
    await expect(finishSession(s.id)).rejects.toThrow('already finished')
  })

  it('adds, reorders and removes exercises, removing their sets too', async () => {
    const a = await createExercise({ name: 'A', type: 'time' })
    const b = await createExercise({ name: 'B', type: 'time' })
    const s = await startSession()
    await addExerciseToSession(s.id, a.id)
    await addExerciseToSession(s.id, b.id)
    await addExerciseToSession(s.id, a.id) // no duplicate
    await reorderSessionExercises(s.id, [b.id, a.id])
    await expect(reorderSessionExercises(s.id, [b.id])).rejects.toThrow('same exercises')

    await addSet(s.id, a.id, { durationSec: 10 })
    await addSet(s.id, b.id, { durationSec: 20 })
    await removeExerciseFromSession(s.id, a.id)

    const loaded = await getSessionWithSets(s.id)
    expect(loaded?.session.exerciseIds).toEqual([b.id])
    expect(loaded?.sets.map((x) => x.durationSec)).toEqual([20])
  })

  it('saves notes and deletes a session with its sets', async () => {
    const e = await createExercise({ name: 'A', type: 'time' })
    const s = await startSession()
    await setSessionNotes(s.id, '  felt strong  ')
    expect((await getSessionWithSets(s.id))?.session.notes).toBe('felt strong')
    await addExerciseToSession(s.id, e.id)
    await addSet(s.id, e.id, { durationSec: 10 })
    await deleteSession(s.id)
    expect(await getSessionWithSets(s.id)).toBeUndefined()
  })

  it('lists finished sessions newest first and by date range', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const e = await createExercise({ name: 'A', type: 'time' })
    const ids: string[] = []
    for (const day of [5, 7, 12]) {
      vi.setSystemTime(new Date(2026, 9, day, 18))
      const s = await startSession()
      await addExerciseToSession(s.id, e.id)
      await addSet(s.id, e.id, { durationSec: 10 })
      await finishSession(s.id)
      ids.push(s.id)
    }
    await startSession() // active, so not listed

    expect((await listSessions()).map((s) => s.id)).toEqual([...ids].reverse())
    expect((await listSessions({ limit: 1 })).map((s) => s.id)).toEqual([ids[2]])
    expect((await listSessionsBetween('2026-10-05', '2026-10-11')).map((s) => s.id)).toEqual([
      ids[0],
      ids[1],
    ])
  })
})
