import { useState } from 'react'
import { createExercise } from '../../data/repos/exercises'
import type { Exercise, ExerciseType } from '../../domain/model'
import { EXERCISE_TYPE_LABELS } from '../format'
import { useAction } from '../hooks/useAction'
import { Button } from './Button'
import { ErrorText, SelectField, TextField } from './Field'
import styles from './AddExercise.module.css'

/** Pick an existing exercise or create one on the spot, without leaving the page. */
export function AddExercise({
  available,
  onAdd,
}: {
  available: Exercise[]
  onAdd: (exercise: Exercise) => void
}) {
  const { run, error, pending } = useAction()
  const [name, setName] = useState('')
  const [type, setType] = useState<ExerciseType>('weight_reps')

  async function create() {
    const created = await run(() => createExercise({ name, type }))
    if (created) {
      onAdd(created)
      setName('')
    }
  }

  return (
    <div className={styles.box}>
      {available.length > 0 && (
        <SelectField
          label="Add an exercise"
          value=""
          onChange={(e) => {
            const exercise = available.find((x) => x.id === e.target.value)
            if (exercise) onAdd(exercise)
          }}
        >
          <option value="" disabled>
            Choose…
          </option>
          {available.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </SelectField>
      )}
      <TextField
        label={available.length > 0 ? 'Or create a new one' : 'Create an exercise'}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Exercise name"
        maxLength={60}
      />
      <SelectField
        label="Its type"
        value={type}
        onChange={(e) => setType(e.target.value as ExerciseType)}
      >
        {Object.entries(EXERCISE_TYPE_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <ErrorText>{error}</ErrorText>
      <Button onClick={create} disabled={name.trim() === '' || pending}>
        Create and add
      </Button>
    </div>
  )
}
