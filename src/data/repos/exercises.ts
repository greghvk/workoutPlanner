import type { Exercise, ExerciseType, ID } from '../../domain/model'
import { db } from '../db'
import { requireFound, ValidationError } from '../errors'
import { cleanName, cleanNotes } from '../validate'

const TYPES: readonly ExerciseType[] = ['weight_reps', 'bodyweight_reps', 'time']

export type ExerciseInput = { name: string; type: ExerciseType; notes?: string }

/** Exercises sorted by name. Archived ones are left out unless asked for. */
export async function listExercises({ includeArchived = false } = {}): Promise<Exercise[]> {
  const all = await db.exercises.toArray()
  return all
    .filter((e) => includeArchived || !e.archived)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
}

export async function getExercise(id: ID): Promise<Exercise | undefined> {
  return db.exercises.get(id)
}

async function assertNameFree(name: string, exceptId?: ID) {
  const lower = name.toLowerCase()
  const clash = await db.exercises
    .filter((e) => !e.archived && e.id !== exceptId && e.name.toLowerCase() === lower)
    .first()
  if (clash) throw new ValidationError(`You already have an exercise called “${clash.name}”`)
}

function assertType(type: ExerciseType) {
  if (!TYPES.includes(type)) throw new ValidationError(`Unknown exercise type: ${type}`)
}

export async function createExercise(input: ExerciseInput): Promise<Exercise> {
  const name = cleanName(input.name, 'Exercise')
  assertType(input.type)
  return db.transaction('rw', db.exercises, async () => {
    await assertNameFree(name)
    const now = Date.now()
    const exercise: Exercise = {
      id: crypto.randomUUID(),
      name,
      type: input.type,
      notes: cleanNotes(input.notes),
      archived: false,
      createdAt: now,
      updatedAt: now,
    }
    await db.exercises.add(exercise)
    return exercise
  })
}

/** The type can only change while the exercise has no logged sets, since sets depend on it. */
export async function updateExercise(id: ID, patch: Partial<ExerciseInput>): Promise<Exercise> {
  return db.transaction('rw', db.exercises, db.sets, async () => {
    const exercise = requireFound(await db.exercises.get(id), 'Exercise')
    const next: Exercise = { ...exercise, updatedAt: Date.now() }
    if (patch.name !== undefined) {
      next.name = cleanName(patch.name, 'Exercise')
      await assertNameFree(next.name, id)
    }
    if (patch.notes !== undefined) next.notes = cleanNotes(patch.notes)
    if (patch.type !== undefined && patch.type !== exercise.type) {
      assertType(patch.type)
      if ((await db.sets.where('exerciseId').equals(id).count()) > 0) {
        throw new ValidationError('The type can’t change once sets have been logged')
      }
      next.type = patch.type
    }
    await db.exercises.put(next)
    return next
  })
}

export async function setExerciseArchived(id: ID, archived: boolean): Promise<void> {
  await db.transaction('rw', db.exercises, async () => {
    const exercise = requireFound(await db.exercises.get(id), 'Exercise')
    if (!archived) await assertNameFree(exercise.name, id)
    await db.exercises.update(id, { archived, updatedAt: Date.now() })
  })
}

/**
 * Deletes an exercise that nothing refers to. One with logged sets or in a workout is archived
 * instead, so history and workouts stay intact.
 */
export async function deleteExercise(id: ID): Promise<'deleted' | 'archived'> {
  return db.transaction('rw', db.exercises, db.sets, db.workouts, async () => {
    requireFound(await db.exercises.get(id), 'Exercise')
    const hasSets = (await db.sets.where('exerciseId').equals(id).count()) > 0
    const inWorkout = await db.workouts
      .filter((w) => w.items.some((item) => item.exerciseId === id))
      .first()
    if (hasSets || inWorkout) {
      await db.exercises.update(id, { archived: true, updatedAt: Date.now() })
      return 'archived'
    }
    await db.exercises.delete(id)
    return 'deleted'
  })
}
