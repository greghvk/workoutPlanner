import type { ExerciseType } from '../../domain/model'
import { Stepper } from '../../ui/components/Field'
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
