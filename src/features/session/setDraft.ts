import type { SetValues } from '../../domain/model'
import { formatKg, parseNumber } from '../../ui/format'

/** A set as typed: raw text per field so partial input like "82," survives. */
export type SetDraft = { weightKg: string; reps: string; durationSec: string }

export function toDraft(values: SetValues): SetDraft {
  return {
    weightKg: values.weightKg === undefined ? '' : formatKg(values.weightKg),
    reps: values.reps === undefined ? '' : String(values.reps),
    durationSec: values.durationSec === undefined ? '' : String(values.durationSec),
  }
}

export function fromDraft(draft: SetDraft): SetValues {
  const values: SetValues = {}
  const weightKg = parseNumber(draft.weightKg)
  const reps = parseNumber(draft.reps)
  const durationSec = parseNumber(draft.durationSec)
  if (weightKg !== undefined) values.weightKg = weightKg
  if (reps !== undefined) values.reps = reps
  if (durationSec !== undefined) values.durationSec = durationSec
  return values
}
