import type { ExerciseType, ID, SetValues } from './model'

/** Estimated one-rep max (Epley). A single rep is taken at face value. */
export function estimatedOneRepMax(weightKg: number, reps: number): number {
  if (reps <= 0) return 0
  if (reps === 1) return weightKg
  return weightKg * (1 + reps / 30)
}

/**
 * - `e1rm`: highest estimated one-rep max so far (weight × reps).
 * - `reps-at-weight`: no earlier set matched both this weight and this many reps
 *   (weight × reps, and bodyweight × reps where the weight is the added weight).
 * - `duration`: longest hold so far (time).
 */
export type PRKind = 'e1rm' | 'reps-at-weight' | 'duration'

export type SetLike = SetValues & { id: ID }
export type SessionSets<S extends SetLike = SetLike> = { sessionId: ID; sets: readonly S[] }
export type PersonalRecord<S extends SetLike = SetLike> = {
  sessionId: ID
  set: S
  kinds: PRKind[]
}

type Point = { weight: number; reps: number }

function toPoint(type: ExerciseType, set: SetValues): Point | undefined {
  const reps = set.reps ?? 0
  if (reps <= 0) return undefined
  if (type === 'weight_reps') {
    if (set.weightKg === undefined || set.weightKg < 0) return undefined
    return { weight: set.weightKg, reps }
  }
  if (type === 'bodyweight_reps') return { weight: Math.max(set.weightKg ?? 0, 0), reps }
  return undefined
}

/**
 * Finds the personal records in an exercise's full history, given as sessions in chronological
 * order with their sets in the order they were logged. Each set is compared with everything
 * before it, including earlier sets in the same session. Nothing in an exercise's first session
 * counts as a PR: there's nothing to beat yet.
 */
export function findPersonalRecords<S extends SetLike>(
  type: ExerciseType,
  sessions: readonly SessionSets<S>[],
): PersonalRecord<S>[] {
  const records: PersonalRecord<S>[] = []
  const previous: Point[] = []
  let bestE1rm = -Infinity
  let bestDuration = -Infinity
  let hasHistory = false

  for (const session of sessions) {
    let loggedThisSession = false
    for (const set of session.sets) {
      const kinds: PRKind[] = []

      if (type === 'time') {
        const duration = set.durationSec ?? 0
        if (duration <= 0) continue
        if (hasHistory && duration > bestDuration) kinds.push('duration')
        bestDuration = Math.max(bestDuration, duration)
      } else {
        const point = toPoint(type, set)
        if (!point) continue
        if (hasHistory) {
          if (type === 'weight_reps' && estimatedOneRepMax(point.weight, point.reps) > bestE1rm) {
            kinds.push('e1rm')
          }
          const matched = previous.some((p) => p.weight >= point.weight && p.reps >= point.reps)
          if (!matched) kinds.push('reps-at-weight')
        }
        previous.push(point)
        if (type === 'weight_reps') {
          bestE1rm = Math.max(bestE1rm, estimatedOneRepMax(point.weight, point.reps))
        }
      }

      loggedThisSession = true
      if (kinds.length > 0) records.push({ sessionId: session.sessionId, set, kinds })
    }
    if (loggedThisSession) hasHistory = true
  }
  return records
}

/**
 * A session's headline number for the progress chart: best estimated 1RM (weight × reps),
 * most reps (bodyweight × reps) or longest hold in seconds (time). Undefined if no valid sets.
 */
export function sessionBest(type: ExerciseType, sets: readonly SetValues[]): number | undefined {
  let best: number | undefined
  for (const set of sets) {
    let value: number | undefined
    if (type === 'time') {
      value = set.durationSec && set.durationSec > 0 ? set.durationSec : undefined
    } else {
      const point = toPoint(type, set)
      if (point) {
        value = type === 'weight_reps' ? estimatedOneRepMax(point.weight, point.reps) : point.reps
      }
    }
    if (value !== undefined && (best === undefined || value > best)) best = value
  }
  return best
}
