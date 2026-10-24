import type { SetInput } from '../../data/repos/sets'
import { formatKg, parseNumber } from '../../ui/format'

/** A set as typed: raw text per field so partial input like "82," survives. */
export type SetDraft = { weightKg: string; reps: string; durationSec: string; note: string }

export function toDraft(input: SetInput): SetDraft {
  return {
    weightKg: input.weightKg === undefined ? '' : formatKg(input.weightKg),
    reps: input.reps === undefined ? '' : String(input.reps),
    durationSec: input.durationSec === undefined ? '' : String(input.durationSec),
    note: input.note ?? '',
  }
}

export function fromDraft(draft: SetDraft): SetInput {
  const input: SetInput = {}
  const weightKg = parseNumber(draft.weightKg)
  const reps = parseNumber(draft.reps)
  const durationSec = parseNumber(draft.durationSec)
  if (weightKg !== undefined) input.weightKg = weightKg
  if (reps !== undefined) input.reps = reps
  if (durationSec !== undefined) input.durationSec = durationSec
  if (draft.note.trim()) input.note = draft.note
  return input
}
