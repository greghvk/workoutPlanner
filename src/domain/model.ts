/** Stored record shapes. Shared by the domain logic and the data layer. */

export type ID = string
/** A calendar day in the user's local time zone, 'YYYY-MM-DD'. */
export type LocalDate = string

export type ExerciseType = 'weight_reps' | 'bodyweight_reps' | 'time'

export type Exercise = {
  id: ID
  name: string
  type: ExerciseType
  notes?: string
  archived: boolean
  createdAt: number
  updatedAt: number
}

export type WorkoutItem = {
  exerciseId: ID
  sets: number
  repMin?: number
  repMax?: number
  targetSec?: number
}

/** A reusable template: an ordered list of exercises with recommended sets and reps. */
export type Workout = {
  id: ID
  name: string
  items: WorkoutItem[]
  archived: boolean
  createdAt: number
  updatedAt: number
}

/** One performed workout. Active while `endedAt` is unset. */
export type Session = {
  id: ID
  workoutId?: ID
  /** The workout's name when the session started, so renames don't rewrite history. */
  workoutName?: string
  exerciseIds: ID[]
  startedAt: number
  endedAt?: number
  date: LocalDate
  notes?: string
  updatedAt: number
}

/**
 * One logged set. Which fields are used depends on the exercise type:
 * weight × reps uses `weightKg` and `reps`; bodyweight × reps uses `reps` and optionally
 * `weightKg` as added weight; time uses `durationSec`.
 */
export type SetEntry = {
  id: ID
  sessionId: ID
  exerciseId: ID
  order: number
  reps?: number
  weightKg?: number
  durationSec?: number
  /** Optional free text about this one set, e.g. "paused reps". */
  note?: string
  createdAt: number
  updatedAt: number
}

export type WeightEntry = {
  date: LocalDate
  weightKg: number
  updatedAt: number
}

export type Meta = {
  key: string
  value: unknown
}

/** The measured part of a set. */
export type SetValues = Pick<SetEntry, 'reps' | 'weightKg' | 'durationSec'>
