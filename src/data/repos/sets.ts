import type { Exercise, ID, SetEntry, SetValues } from '../../domain/model'
import { db } from '../db'
import { requireFound, ValidationError } from '../errors'
import { cleanNotes, kilograms, wholeNumber } from '../validate'
import type { SessionWithSets } from './sessions'

/** What the user enters for a set: its measured values plus an optional note. */
export type SetInput = SetValues & { note?: string }

/** The validated values the exercise type uses, plus the trimmed note if there is one. */
function cleanInput(exercise: Exercise, input: SetInput): SetInput {
  const note = cleanNotes(input.note)
  return note ? { ...cleanValues(exercise, input), note } : cleanValues(exercise, input)
}

/** Keeps only the fields the exercise type uses, validated. */
function cleanValues(exercise: Exercise, values: SetValues): SetValues {
  switch (exercise.type) {
    case 'weight_reps':
      if (values.weightKg === undefined || values.reps === undefined) {
        throw new ValidationError('Enter both weight and reps')
      }
      return {
        weightKg: kilograms(values.weightKg, 'Weight', 0, 1000),
        reps: wholeNumber(values.reps, 'Reps', 1, 1000),
      }
    case 'bodyweight_reps': {
      if (values.reps === undefined) throw new ValidationError('Enter the reps')
      const cleaned: SetValues = { reps: wholeNumber(values.reps, 'Reps', 1, 1000) }
      if (values.weightKg) cleaned.weightKg = kilograms(values.weightKg, 'Added weight', 0, 500)
      return cleaned
    }
    case 'time':
      if (values.durationSec === undefined) throw new ValidationError('Enter the time')
      return { durationSec: wholeNumber(values.durationSec, 'Time (seconds)', 1, 86400) }
  }
}

/** Logs a set at the end of the exercise's sets in this session. */
export async function addSet(sessionId: ID, exerciseId: ID, input: SetInput): Promise<SetEntry> {
  return db.transaction('rw', db.sessions, db.sets, db.exercises, async () => {
    const session = requireFound(await db.sessions.get(sessionId), 'Workout session')
    if (!session.exerciseIds.includes(exerciseId)) {
      throw new ValidationError('Add the exercise to this workout first')
    }
    const exercise = requireFound(await db.exercises.get(exerciseId), 'Exercise')
    const existing = await db.sets
      .where('sessionId')
      .equals(sessionId)
      .filter((s) => s.exerciseId === exerciseId)
      .toArray()
    const now = Date.now()
    const set: SetEntry = {
      id: crypto.randomUUID(),
      sessionId,
      exerciseId,
      order: Math.max(0, ...existing.map((s) => s.order)) + 1,
      ...cleanInput(exercise, input),
      createdAt: now,
      updatedAt: now,
    }
    await db.sets.add(set)
    await db.sessions.update(sessionId, { updatedAt: now })
    return set
  })
}

/** Replaces the set's values and note; a missing or blank note clears it. */
export async function updateSet(id: ID, input: SetInput): Promise<SetEntry> {
  return db.transaction('rw', db.sets, db.exercises, async () => {
    const set = requireFound(await db.sets.get(id), 'Set')
    const exercise = requireFound(await db.exercises.get(set.exerciseId), 'Exercise')
    const next: SetEntry = {
      id: set.id,
      sessionId: set.sessionId,
      exerciseId: set.exerciseId,
      order: set.order,
      createdAt: set.createdAt,
      ...cleanInput(exercise, input),
      updatedAt: Date.now(),
    }
    await db.sets.put(next)
    return next
  })
}

export async function deleteSet(id: ID): Promise<void> {
  await db.sets.delete(id)
}

/**
 * Every session that has sets for this exercise, oldest first, with those sets in logged order.
 * Feeds personal records and the progress chart.
 */
export async function exerciseHistory(exerciseId: ID): Promise<SessionWithSets[]> {
  const sets = await db.sets.where('exerciseId').equals(exerciseId).toArray()
  const bySession = new Map<ID, SetEntry[]>()
  for (const set of sets) {
    const list = bySession.get(set.sessionId)
    if (list) list.push(set)
    else bySession.set(set.sessionId, [set])
  }
  const sessions = await db.sessions.bulkGet([...bySession.keys()])
  return sessions
    .filter((s) => s !== undefined)
    .sort((a, b) => a.startedAt - b.startedAt)
    .map((session) => ({
      session,
      sets: bySession.get(session.id)!.sort((a, b) => a.order - b.order),
    }))
}

/**
 * The most recent sessions before `sessionId` that included this exercise, newest first.
 * Shown while logging so progress is visible.
 */
export async function previousPerformance(
  exerciseId: ID,
  { beforeSessionId, limit = 3 }: { beforeSessionId?: ID; limit?: number } = {},
): Promise<SessionWithSets[]> {
  const history = await exerciseHistory(exerciseId)
  const current = beforeSessionId ? await db.sessions.get(beforeSessionId) : undefined
  return history
    .filter(({ session }) => session.id !== beforeSessionId)
    .filter(({ session }) => !current || session.startedAt < current.startedAt)
    .reverse()
    .slice(0, limit)
}

/** When the most recent set still in this session was logged, or undefined if it has none. */
export async function lastSetLoggedAt(sessionId: ID): Promise<number | undefined> {
  const sets = await db.sets.where('sessionId').equals(sessionId).toArray()
  return sets.length > 0 ? Math.max(...sets.map((s) => s.createdAt)) : undefined
}
