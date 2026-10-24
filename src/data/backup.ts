import type { Exercise, Session, SetEntry, WeightEntry, Workout } from '../domain/model'
import { isLocalDate } from '../domain/dates'
import { db } from './db'
import { ValidationError } from './errors'

export const BACKUP_FORMAT = 'workout-planner-backup'
export const BACKUP_VERSION = 1

export type Backup = {
  format: typeof BACKUP_FORMAT
  version: number
  exportedAt: number
  exercises: Exercise[]
  workouts: Workout[]
  sessions: Session[]
  sets: SetEntry[]
  weights: WeightEntry[]
}

export type BackupSummary = {
  exportedAt: number
  exercises: number
  workouts: number
  sessions: number
  sets: number
  weights: number
}

const LAST_EXPORT_KEY = 'lastExportAt'

export async function createBackup(): Promise<Backup> {
  return db.transaction(
    'r',
    [db.exercises, db.workouts, db.sessions, db.sets, db.weights],
    async () => ({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: Date.now(),
      exercises: await db.exercises.toArray(),
      workouts: await db.workouts.toArray(),
      sessions: await db.sessions.toArray(),
      sets: await db.sets.toArray(),
      weights: await db.weights.toArray(),
    }),
  )
}

export async function recordExport(at: number): Promise<void> {
  await db.meta.put({ key: LAST_EXPORT_KEY, value: at })
}

export async function lastExportAt(): Promise<number | undefined> {
  const entry = await db.meta.get(LAST_EXPORT_KEY)
  return typeof entry?.value === 'number' ? entry.value : undefined
}

// --- Validation -------------------------------------------------------------------------------

type Check = (value: unknown) => boolean
const isString: Check = (v) => typeof v === 'string' && v.length > 0
const isNumber: Check = (v) => typeof v === 'number' && Number.isFinite(v)
const isBoolean: Check = (v) => typeof v === 'boolean'
const optional =
  (check: Check): Check =>
  (v) =>
    v === undefined || check(v)
const isDate: Check = (v) => typeof v === 'string' && isLocalDate(v)
const isStringArray: Check = (v) => Array.isArray(v) && v.every(isString)
const isExerciseType: Check = (v) => v === 'weight_reps' || v === 'bodyweight_reps' || v === 'time'
const isItems: Check = (v) =>
  Array.isArray(v) &&
  v.every((item) =>
    matches(item, {
      exerciseId: isString,
      sets: isNumber,
      repMin: optional(isNumber),
      repMax: optional(isNumber),
      targetSec: optional(isNumber),
    }),
  )

function matches(value: unknown, shape: Record<string, Check>): boolean {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return Object.entries(shape).every(([key, check]) => check(record[key]))
}

const SHAPES = {
  exercises: {
    id: isString,
    name: isString,
    type: isExerciseType,
    notes: optional((v) => typeof v === 'string'),
    archived: isBoolean,
    createdAt: isNumber,
    updatedAt: isNumber,
  },
  workouts: {
    id: isString,
    name: isString,
    items: isItems,
    archived: isBoolean,
    createdAt: isNumber,
    updatedAt: isNumber,
  },
  sessions: {
    id: isString,
    workoutId: optional(isString),
    workoutName: optional(isString),
    exerciseIds: isStringArray,
    startedAt: isNumber,
    endedAt: optional(isNumber),
    date: isDate,
    notes: optional((v) => typeof v === 'string'),
    updatedAt: isNumber,
  },
  sets: {
    id: isString,
    sessionId: isString,
    exerciseId: isString,
    order: isNumber,
    reps: optional(isNumber),
    weightKg: optional(isNumber),
    durationSec: optional(isNumber),
    note: optional((v) => typeof v === 'string'),
    createdAt: isNumber,
    updatedAt: isNumber,
  },
  weights: { date: isDate, weightKg: isNumber, updatedAt: isNumber },
} satisfies Record<string, Record<string, Check>>

const LABELS: Record<keyof typeof SHAPES, string> = {
  exercises: 'exercise',
  workouts: 'workout',
  sessions: 'workout session',
  sets: 'set',
  weights: 'weigh-in',
}

/**
 * Parses and checks a backup file's text. Throws a ValidationError describing the first problem,
 * so nothing is imported from a damaged or foreign file.
 */
export function parseBackup(text: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new ValidationError('That file isn’t a backup: it isn’t valid JSON.')
  }
  if (!matches(data, { format: (v) => v === BACKUP_FORMAT })) {
    throw new ValidationError('That file isn’t a backup from this app.')
  }
  const backup = data as Record<string, unknown>
  if (!isNumber(backup.version) || (backup.version as number) > BACKUP_VERSION) {
    throw new ValidationError(
      'That backup comes from a newer version of the app. Update the app first.',
    )
  }
  for (const [table, shape] of Object.entries(SHAPES) as [
    keyof typeof SHAPES,
    Record<string, Check>,
  ][]) {
    const rows = backup[table]
    if (!Array.isArray(rows))
      throw new ValidationError(`The backup is missing its ${LABELS[table]}s.`)
    const bad = rows.findIndex((row) => !matches(row, shape))
    if (bad !== -1)
      throw new ValidationError(`The backup has a damaged ${LABELS[table]} (number ${bad + 1}).`)
  }

  const parsed = backup as unknown as Backup
  const exerciseIds = new Set(parsed.exercises.map((e) => e.id))
  const sessionIds = new Set(parsed.sessions.map((s) => s.id))
  if (parsed.sets.some((s) => !exerciseIds.has(s.exerciseId) || !sessionIds.has(s.sessionId))) {
    throw new ValidationError('The backup has sets that point to missing exercises or workouts.')
  }
  if (parsed.workouts.some((w) => w.items.some((i) => !exerciseIds.has(i.exerciseId)))) {
    throw new ValidationError('The backup has workouts that point to missing exercises.')
  }
  if (parsed.sessions.filter((s) => s.endedAt === undefined).length > 1) {
    throw new ValidationError('The backup has more than one workout in progress.')
  }
  return parsed
}

export function summarize(backup: Backup): BackupSummary {
  return {
    exportedAt: backup.exportedAt,
    exercises: backup.exercises.length,
    workouts: backup.workouts.length,
    sessions: backup.sessions.length,
    sets: backup.sets.length,
    weights: backup.weights.length,
  }
}

/** Replaces everything on this device with the backup, all or nothing. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await db.transaction(
    'rw',
    [db.exercises, db.workouts, db.sessions, db.sets, db.weights],
    async () => {
      await Promise.all([
        db.exercises.clear(),
        db.workouts.clear(),
        db.sessions.clear(),
        db.sets.clear(),
        db.weights.clear(),
      ])
      await db.exercises.bulkAdd(backup.exercises)
      await db.workouts.bulkAdd(backup.workouts)
      await db.sessions.bulkAdd(backup.sessions)
      await db.sets.bulkAdd(backup.sets)
      await db.weights.bulkAdd(backup.weights)
    },
  )
}
