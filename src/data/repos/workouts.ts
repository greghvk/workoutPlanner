import type { ID, Workout, WorkoutItem } from '../../domain/model'
import { db } from '../db'
import { requireFound, ValidationError } from '../errors'
import { cleanName, wholeNumber } from '../validate'

export type WorkoutInput = { name: string; items: WorkoutItem[] }

export async function listWorkouts({ includeArchived = false } = {}): Promise<Workout[]> {
  const all = await db.workouts.toArray()
  return all
    .filter((w) => includeArchived || !w.archived)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
}

export async function getWorkout(id: ID): Promise<Workout | undefined> {
  return db.workouts.get(id)
}

async function cleanItems(items: WorkoutItem[]): Promise<WorkoutItem[]> {
  const seen = new Set<ID>()
  const cleaned: WorkoutItem[] = []
  for (const item of items) {
    const exercise = await db.exercises.get(item.exerciseId)
    if (!exercise) throw new ValidationError('A workout exercise no longer exists')
    if (seen.has(item.exerciseId)) {
      throw new ValidationError(`“${exercise.name}” is in this workout twice`)
    }
    seen.add(item.exerciseId)

    const out: WorkoutItem = {
      exerciseId: item.exerciseId,
      sets: wholeNumber(item.sets, `Sets for ${exercise.name}`, 1, 20),
    }
    if (exercise.type === 'time') {
      if (item.targetSec !== undefined) {
        out.targetSec = wholeNumber(item.targetSec, `Target time for ${exercise.name}`, 1, 3600)
      }
    } else {
      if (item.repMin !== undefined) {
        out.repMin = wholeNumber(item.repMin, `Minimum reps for ${exercise.name}`, 1, 100)
      }
      if (item.repMax !== undefined) {
        out.repMax = wholeNumber(item.repMax, `Maximum reps for ${exercise.name}`, 1, 100)
      }
      if (out.repMin !== undefined && out.repMax !== undefined && out.repMin > out.repMax) {
        throw new ValidationError(`Rep range for ${exercise.name} goes from high to low`)
      }
    }
    cleaned.push(out)
  }
  return cleaned
}

export async function createWorkout(input: WorkoutInput): Promise<Workout> {
  const name = cleanName(input.name, 'Workout')
  return db.transaction('rw', db.workouts, db.exercises, async () => {
    const now = Date.now()
    const workout: Workout = {
      id: crypto.randomUUID(),
      name,
      items: await cleanItems(input.items),
      archived: false,
      createdAt: now,
      updatedAt: now,
    }
    await db.workouts.add(workout)
    return workout
  })
}

export async function updateWorkout(id: ID, patch: Partial<WorkoutInput>): Promise<Workout> {
  return db.transaction('rw', db.workouts, db.exercises, async () => {
    const workout = requireFound(await db.workouts.get(id), 'Workout')
    const next: Workout = { ...workout, updatedAt: Date.now() }
    if (patch.name !== undefined) next.name = cleanName(patch.name, 'Workout')
    if (patch.items !== undefined) next.items = await cleanItems(patch.items)
    await db.workouts.put(next)
    return next
  })
}

export async function setWorkoutArchived(id: ID, archived: boolean): Promise<void> {
  const updated = await db.workouts.update(id, { archived, updatedAt: Date.now() })
  if (!updated) requireFound(undefined, 'Workout')
}

/** Deletes a workout never used for a session; a used one is archived instead. */
export async function deleteWorkout(id: ID): Promise<'deleted' | 'archived'> {
  return db.transaction('rw', db.workouts, db.sessions, async () => {
    requireFound(await db.workouts.get(id), 'Workout')
    if ((await db.sessions.where('workoutId').equals(id).count()) > 0) {
      await db.workouts.update(id, { archived: true, updatedAt: Date.now() })
      return 'archived'
    }
    await db.workouts.delete(id)
    return 'deleted'
  })
}
