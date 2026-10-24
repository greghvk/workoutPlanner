import { useState } from 'react'
import type { ExerciseType } from '../../domain/model'
import { Button } from '../../ui/components/Button'
import { Stepper, TextField } from '../../ui/components/Field'
import styles from './ExerciseCard.module.css'
import type { SetDraft } from './setDraft'

export function SetFields({
  type,
  draft,
  onChange,
}: {
  type: ExerciseType
  draft: SetDraft
  onChange: (draft: SetDraft) => void
}) {
  const set = (patch: Partial<SetDraft>) => onChange({ ...draft, ...patch })
  return (
    <div className={styles.inputs}>
      {type === 'weight_reps' && (
        <Stepper
          label="Weight (kg)"
          value={draft.weightKg}
          step={2.5}
          decimal
          onChange={(weightKg) => set({ weightKg })}
        />
      )}
      {type !== 'time' && (
        <Stepper
          label="Reps"
          value={draft.reps}
          step={1}
          min={1}
          onChange={(reps) => set({ reps })}
        />
      )}
      {type === 'bodyweight_reps' && (
        <Stepper
          label="Added (kg)"
          value={draft.weightKg}
          step={2.5}
          decimal
          onChange={(weightKg) => set({ weightKg })}
        />
      )}
      {type === 'time' && (
        <Stepper
          label="Seconds"
          value={draft.durationSec}
          step={5}
          min={1}
          onChange={(durationSec) => set({ durationSec })}
        />
      )}
    </div>
  )
}

/**
 * The set's optional note. When `collapsible`, it stays behind a "+ Note" button until wanted,
 * so the usual case (no note) keeps the form short.
 */
export function SetNoteField({
  value,
  onChange,
  collapsible = false,
}: {
  value: string
  onChange: (note: string) => void
  collapsible?: boolean
}) {
  const [open, setOpen] = useState(!collapsible || value !== '')
  if (!open) {
    return (
      <Button size="small" variant="ghost" className={styles.addNote} onClick={() => setOpen(true)}>
        + Note
      </Button>
    )
  }
  return (
    <TextField
      label="Note"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      // Opened on purpose, so typing can start straight away.
      autoFocus={collapsible}
      autoComplete="off"
      enterKeyHint="done"
      placeholder="Paused reps, felt heavy…"
    />
  )
}
