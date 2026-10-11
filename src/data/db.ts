import Dexie, { type Table } from 'dexie'
import type {
  Exercise,
  ID,
  LocalDate,
  Meta,
  Session,
  SetEntry,
  WeightEntry,
  Workout,
} from '../domain/model'

export type PlannerDB = Dexie & {
  exercises: Table<Exercise, ID>
  workouts: Table<Workout, ID>
  sessions: Table<Session, ID>
  sets: Table<SetEntry, ID>
  weights: Table<WeightEntry, LocalDate>
  meta: Table<Meta, string>
}

export const db = new Dexie('planner') as PlannerDB

// Only indexed fields are listed. Add a new version() for every schema change, never edit one.
db.version(1).stores({
  exercises: 'id, name',
  workouts: 'id, name',
  sessions: 'id, startedAt, date, workoutId',
  sets: 'id, sessionId, exerciseId',
  weights: 'date',
  meta: 'key',
})
