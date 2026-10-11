import { findPersonalRecords, type PRKind } from '../../domain/records'
import type { Exercise, ID, Session, SetEntry } from '../../domain/model'
import { db } from '../db'

export type RecordEntry = { exercise: Exercise; session: Session; set: SetEntry; kinds: PRKind[] }

/** Every personal record across all exercises, oldest first. */
export async function listPersonalRecords(): Promise<RecordEntry[]> {
  const [exercises, sessions, sets] = await Promise.all([
    db.exercises.toArray(),
    db.sessions.toArray(),
    db.sets.toArray(),
  ])
  const sessionById = new Map(sessions.map((s) => [s.id, s]))
  const setsByExercise = new Map<ID, SetEntry[]>()
  for (const set of sets) {
    const list = setsByExercise.get(set.exerciseId)
    if (list) list.push(set)
    else setsByExercise.set(set.exerciseId, [set])
  }

  const records: RecordEntry[] = []
  for (const exercise of exercises) {
    const bySession = new Map<ID, SetEntry[]>()
    for (const set of setsByExercise.get(exercise.id) ?? []) {
      if (!sessionById.has(set.sessionId)) continue
      const list = bySession.get(set.sessionId)
      if (list) list.push(set)
      else bySession.set(set.sessionId, [set])
    }
    const history = [...bySession.entries()]
      .map(([sessionId, list]) => ({
        sessionId,
        sets: list.sort((a, b) => a.order - b.order),
      }))
      .sort(
        (a, b) => sessionById.get(a.sessionId)!.startedAt - sessionById.get(b.sessionId)!.startedAt,
      )
    for (const record of findPersonalRecords(exercise.type, history)) {
      records.push({
        exercise,
        session: sessionById.get(record.sessionId)!,
        set: record.set,
        kinds: record.kinds,
      })
    }
  }
  return records.sort(
    (a, b) => a.session.startedAt - b.session.startedAt || a.set.order - b.set.order,
  )
}
