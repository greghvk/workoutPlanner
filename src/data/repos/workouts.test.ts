import { beforeEach, describe, expect, it } from 'vitest'
import { resetDatabase } from '../testing'
import { createExercise } from './exercises'
import { finishSession, startSession } from './sessions'
import { addSet } from './sets'
import { createWorkout, deleteWorkout, getWorkout, listWorkouts, updateWorkout } from './workouts'

beforeEach(resetDatabase)

async function exercises() {
  const bench = await createExercise({ name: 'Bench', type: 'weight_reps' })
  const plank = await createExercise({ name: 'Plank', type: 'time' })
  return { bench, plank }
}

describe('workouts', () => {
  it('keeps only the fields that fit each exercise type', async () => {
    const { bench, plank } = await exercises()
    const w = await createWorkout({
      name: 'Push',
      items: [
        { exerciseId: bench.id, sets: 3, repMin: 8, repMax: 12, targetSec: 99 },
        { exerciseId: plank.id, sets: 2, targetSec: 60, repMin: 5 },
      ],
    })
    expect(w.items).toEqual([
      { exerciseId: bench.id, sets: 3, repMin: 8, repMax: 12 },
      { exerciseId: plank.id, sets: 2, targetSec: 60 },
    ])
    expect((await listWorkouts()).map((x) => x.name)).toEqual(['Push'])
  })

  it('rejects bad items', async () => {
    const { bench } = await exercises()
    const make = (items: Parameters<typeof createWorkout>[0]['items']) =>
      createWorkout({ name: 'W', items })
    await expect(make([{ exerciseId: 'missing', sets: 3 }])).rejects.toThrow('no longer exists')
    await expect(make([{ exerciseId: bench.id, sets: 0 }])).rejects.toThrow('Sets for Bench')
    await expect(make([{ exerciseId: bench.id, sets: 3, repMin: 12, repMax: 8 }])).rejects.toThrow(
      'high to low',
    )
    await expect(
      make([
        { exerciseId: bench.id, sets: 3 },
        { exerciseId: bench.id, sets: 3 },
      ]),
    ).rejects.toThrow('twice')
  })

  it('renames and reorders', async () => {
    const { bench, plank } = await exercises()
    const w = await createWorkout({
      name: 'A',
      items: [
        { exerciseId: bench.id, sets: 3 },
        { exerciseId: plank.id, sets: 1 },
      ],
    })
    const updated = await updateWorkout(w.id, {
      name: 'B',
      items: [...w.items].reverse(),
    })
    expect(updated.name).toBe('B')
    expect(updated.items.map((i) => i.exerciseId)).toEqual([plank.id, bench.id])
  })

  it('deletes unused workouts and archives used ones', async () => {
    const { bench } = await exercises()
    const unused = await createWorkout({ name: 'U', items: [] })
    const used = await createWorkout({ name: 'X', items: [{ exerciseId: bench.id, sets: 1 }] })
    const s = await startSession({ workoutId: used.id })
    await addSet(s.id, bench.id, { weightKg: 50, reps: 5 })
    await finishSession(s.id)

    expect(await deleteWorkout(unused.id)).toBe('deleted')
    expect(await deleteWorkout(used.id)).toBe('archived')
    expect((await getWorkout(used.id))?.archived).toBe(true)
  })
})
