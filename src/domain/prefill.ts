import type { SetValues, WorkoutItem } from './model'

/**
 * Suggested values for the next set of an exercise in the current session:
 * 1. the set in the same position from the last session that included this exercise,
 * 2. otherwise a repeat of the set just logged in this session,
 * 3. otherwise the last set from the previous session,
 * 4. otherwise the workout's target (minimum reps, or target time).
 */
export function suggestNextSet(
  previousSession: readonly SetValues[],
  currentSession: readonly SetValues[],
  target?: Pick<WorkoutItem, 'repMin' | 'targetSec'>,
): SetValues {
  const source =
    previousSession[currentSession.length] ?? currentSession.at(-1) ?? previousSession.at(-1)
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
