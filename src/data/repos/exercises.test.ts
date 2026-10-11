import { beforeEach, describe, expect, it } from 'vitest'
import { resetDatabase } from '../testing'
import {
  createExercise,
  deleteExercise,
  getExercise,
  listExercises,
  setExerciseArchived,
  updateExercise,
} from './exercises'
import { addSet } from './sets'
import { startSession } from './sessions'
import { createWorkout } from './workouts'

beforeEach(resetDatabase)

describe('exercises', () => {
  it('creates, lists by name and tidies input', async () => {
    await createExercise({ name: '  squat ', type: 'weight_reps' })
    await createExercise({ name: 'Bench   press', type: 'weight_reps', notes: '  ' })
    const list = await listExercises()
    expect(list.map((e) => e.name)).toEqual(['Bench press', 'squat'])
    expect(list[0].notes).toBeUndefined()
  })

  it('rejects blank and duplicate names, ignoring case', async () => {
    await expect(createExercise({ name: '  ', type: 'time' })).rejects.toThrow('needs a name')
    await createExercise({ name: 'Plank', type: 'time' })
    await expect(createExercise({ name: 'plank', type: 'time' })).rejects.toThrow('already have')
  })

  it('allows reusing the name of an archived exercise, but not restoring both', async () => {
    const old = await createExercise({ name: 'Plank', type: 'time' })
    await setExerciseArchived(old.id, true)
    await createExercise({ name: 'Plank', type: 'time' })
    expect(await listExercises()).toHaveLength(1)
    expect(await listExercises({ includeArchived: true })).toHaveLength(2)
    await expect(setExerciseArchived(old.id, false)).rejects.toThrow('already have')
  })

  it('changes type only while there are no sets', async () => {
    const e = await createExercise({ name: 'Dips', type: 'weight_reps' })
    expect((await updateExercise(e.id, { type: 'bodyweight_reps' })).type).toBe('bodyweight_reps')
    const session = await startSession()
    const { addExerciseToSession } = await import('./sessions')
    await addExerciseToSession(session.id, e.id)
    await addSet(session.id, e.id, { reps: 10 })
    await expect(updateExercise(e.id, { type: 'time' })).rejects.toThrow('can’t change')
    expect((await updateExercise(e.id, { name: 'Ring dips' })).name).toBe('Ring dips')
  })

  it('deletes unused exercises and archives used ones', async () => {
    const unused = await createExercise({ name: 'A', type: 'time' })
    const inWorkout = await createExercise({ name: 'B', type: 'time' })
    await createWorkout({ name: 'W', items: [{ exerciseId: inWorkout.id, sets: 3 }] })

    expect(await deleteExercise(unused.id)).toBe('deleted')
    expect(await getExercise(unused.id)).toBeUndefined()
    expect(await deleteExercise(inWorkout.id)).toBe('archived')
    expect((await getExercise(inWorkout.id))?.archived).toBe(true)
  })
})
