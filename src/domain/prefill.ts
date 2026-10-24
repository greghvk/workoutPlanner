import type { SetValues, WorkoutItem } from './model'

/**
 * Suggested values for the next set of an exercise in the current session:
 * 1. a repeat of the set just logged in this session,
 * 2. otherwise (the first set) the first set from the last session that included this exercise,
 * 3. otherwise the workout's target (minimum reps, or target time).
 */
export function suggestNextSet(
  previousSession: readonly SetValues[],
  currentSession: readonly SetValues[],
  target?: Pick<WorkoutItem, 'repMin' | 'targetSec'>,
): SetValues {
  const source = currentSession.at(-1) ?? previousSession[0]
  if (source) {
    return pick(source)
  }
  const fromTarget: SetValues = {}
  if (target?.repMin !== undefined) fromTarget.reps = target.repMin
  if (target?.targetSec !== undefined) fromTarget.durationSec = target.targetSec
  return fromTarget
}

function pick({ reps, weightKg, durationSec }: SetValues): SetValues {
  const values: SetValues = {}
  if (reps !== undefined) values.reps = reps
  if (weightKg !== undefined) values.weightKg = weightKg
  if (durationSec !== undefined) values.durationSec = durationSec
  return values
}
