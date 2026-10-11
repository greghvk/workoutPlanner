import { toLocalDate } from '../../domain/dates'
import type { ID, LocalDate, Session, SetEntry } from '../../domain/model'
import { db } from '../db'
import { requireFound, ValidationError } from '../errors'
import { cleanNotes } from '../validate'

export type SessionWithSets = { session: Session; sets: SetEntry[] }

/** The unfinished session, if any. There is at most one. */
export async function getActiveSession(): Promise<Session | undefined> {
  return db.sessions
    .orderBy('startedAt')
    .reverse()
    .filter((s) => s.endedAt === undefined)
    .first()
}

export async function getSession(id: ID): Promise<Session | undefined> {
  return db.sessions.get(id)
}

/** Starts a session from a workout (copying its exercise order) or an empty one. */
export async function startSession({ workoutId }: { workoutId?: ID } = {}): Promise<Session> {
  return db.transaction('rw', db.sessions, db.workouts, async () => {
    if (await getActiveSession()) {
      throw new ValidationError('Finish or discard the current workout before starting another')
    }
    const workout = workoutId
      ? requireFound(await db.workouts.get(workoutId), 'Workout')
      : undefined
    const now = Date.now()
    const session: Session = {
      id: crypto.randomUUID(),
      workoutId: workout?.id,
      workoutName: workout?.name,
      exerciseIds: workout ? workout.items.map((item) => item.exerciseId) : [],
      startedAt: now,
      date: toLocalDate(new Date(now)),
      updatedAt: now,
    }
    await db.sessions.add(session)
    return session
  })
}

async function requireActive(id: ID): Promise<Session> {
  const session = requireFound(await db.sessions.get(id), 'Workout session')
  if (session.endedAt !== undefined) throw new ValidationError('This workout is already finished')
  return session
}

/**
 * Ends the session. A session with no sets logged is discarded rather than saved.
 */
export async function finishSession(id: ID): Promise<'finished' | 'discarded'> {
  return db.transaction('rw', db.sessions, db.sets, async () => {
    await requireActive(id)
    if ((await db.sets.where('sessionId').equals(id).count()) === 0) {
      await db.sessions.delete(id)
      return 'discarded'
    }
    const now = Date.now()
    await db.sessions.update(id, { endedAt: now, updatedAt: now })
    return 'finished'
  })
}

export async function setSessionNotes(id: ID, notes: string): Promise<void> {
  await db.transaction('rw', db.sessions, async () => {
    requireFound(await db.sessions.get(id), 'Workout session')
    await db.sessions.update(id, { notes: cleanNotes(notes), updatedAt: Date.now() })
  })
}

export async function addExerciseToSession(id: ID, exerciseId: ID): Promise<void> {
  await db.transaction('rw', db.sessions, db.exercises, async () => {
    const session = requireFound(await db.sessions.get(id), 'Workout session')
    requireFound(await db.exercises.get(exerciseId), 'Exercise')
    if (session.exerciseIds.includes(exerciseId)) return
    await db.sessions.update(id, {
      exerciseIds: [...session.exerciseIds, exerciseId],
      updatedAt: Date.now(),
    })
  })
}

/** Removes an exercise from the session along with the sets logged for it there. */
export async function removeExerciseFromSession(id: ID, exerciseId: ID): Promise<void> {
  await db.transaction('rw', db.sessions, db.sets, async () => {
    const session = requireFound(await db.sessions.get(id), 'Workout session')
    await db.sets
      .where('sessionId')
      .equals(id)
      .filter((s) => s.exerciseId === exerciseId)
      .delete()
    await db.sessions.update(id, {
      exerciseIds: session.exerciseIds.filter((e) => e !== exerciseId),
      updatedAt: Date.now(),
    })
  })
}

export async function reorderSessionExercises(id: ID, exerciseIds: ID[]): Promise<void> {
  await db.transaction('rw', db.sessions, async () => {
    const session = requireFound(await db.sessions.get(id), 'Workout session')
    const same =
      exerciseIds.length === session.exerciseIds.length &&
      new Set(exerciseIds).size === exerciseIds.length &&
      exerciseIds.every((e) => session.exerciseIds.includes(e))
    if (!same) throw new ValidationError('The new order must contain the same exercises')
    await db.sessions.update(id, { exerciseIds, updatedAt: Date.now() })
  })
}

export async function deleteSession(id: ID): Promise<void> {
  await db.transaction('rw', db.sessions, db.sets, async () => {
    await db.sets.where('sessionId').equals(id).delete()
    await db.sessions.delete(id)
  })
}

/** Finished sessions, newest first. */
export async function listSessions({ limit }: { limit?: number } = {}): Promise<Session[]> {
  let query = db.sessions
    .orderBy('startedAt')
    .reverse()
    .filter((s) => s.endedAt !== undefined)
  if (limit !== undefined) query = query.limit(limit)
  return query.toArray()
}

/** Finished sessions on dates from `from` to `to` inclusive, oldest first. */
export async function listSessionsBetween(from: LocalDate, to: LocalDate): Promise<Session[]> {
  const sessions = await db.sessions
    .where('date')
    .between(from, to, true, true)
    .filter((s) => s.endedAt !== undefined)
    .toArray()
  return sessions.sort((a, b) => a.startedAt - b.startedAt)
}

export async function getSessionWithSets(id: ID): Promise<SessionWithSets | undefined> {
  const session = await db.sessions.get(id)
  if (!session) return undefined
  const sets = await db.sets.where('sessionId').equals(id).sortBy('order')
  return { session, sets }
}
