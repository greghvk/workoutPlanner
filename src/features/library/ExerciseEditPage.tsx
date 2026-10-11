import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { db } from '../../data/db'
import {
  createExercise,
  deleteExercise,
  getExercise,
  updateExercise,
} from '../../data/repos/exercises'
import type { Exercise, ExerciseType, ID } from '../../domain/model'
import { Button, ConfirmButton } from '../../ui/components/Button'
import { ErrorText, SelectField, TextArea, TextField } from '../../ui/components/Field'
import { PageHeader } from '../../ui/components/PageHeader'
import { Stack } from '../../ui/components/Stack'
import { EXERCISE_TYPE_LABELS } from '../../ui/format'
import { useAction } from '../../ui/hooks/useAction'

export function ExerciseEditPage() {
  const { id = 'new' } = useParams()
  const isNew = id === 'new'

  const loaded = useLiveQuery(async () => {
    if (isNew) return { exercise: undefined, setCount: 0 }
    const exercise = await getExercise(id)
    const setCount = await db.sets.where('exerciseId').equals(id).count()
    return { exercise, setCount }
  }, [id, isNew])

  if (!loaded) return null
  if (!isNew && !loaded.exercise) {
    return <PageHeader title="Exercise not found" backTo="/library/exercises" />
  }
  return <ExerciseForm key={id} id={id} exercise={loaded.exercise} setCount={loaded.setCount} />
}

function ExerciseForm({
  id,
  exercise,
  setCount,
}: {
  id: ID
  exercise: Exercise | undefined
  setCount: number
}) {
  const isNew = exercise === undefined
  const navigate = useNavigate()
  const { run, error, pending } = useAction()
  const [name, setName] = useState(exercise?.name ?? '')
  const [type, setType] = useState<ExerciseType>(exercise?.type ?? 'weight_reps')
  const [notes, setNotes] = useState(exercise?.notes ?? '')

  const typeLocked = setCount > 0

  async function save(event: FormEvent) {
    event.preventDefault()
    const input = { name, type, notes }
    const saved = await run(() => (isNew ? createExercise(input) : updateExercise(id, input)))
    if (saved) navigate('/library/exercises')
  }

  async function remove() {
    const result = await run(() => deleteExercise(id))
    if (result) navigate('/library/exercises')
  }

  return (
    <>
      <PageHeader title={isNew ? 'New exercise' : 'Edit exercise'} backTo="/library/exercises" />
      <form onSubmit={save}>
        <Stack>
          <TextField
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Bench Press"
            autoFocus={isNew}
            maxLength={60}
          />
          <SelectField
            label="Type"
            value={type}
            onChange={(e) => setType(e.target.value as ExerciseType)}
            disabled={typeLocked}
            hint={
              typeLocked
                ? 'The type is fixed once sets have been logged.'
                : 'Bodyweight exercises can still take added weight, like a weighted vest.'
            }
          >
            {Object.entries(EXERCISE_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          <TextArea
            label="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Grip, seat height, cues…"
          />
          <ErrorText>{error}</ErrorText>
          <Button type="submit" variant="primary" size="large" block disabled={pending}>
            {isNew ? 'Add exercise' : 'Save'}
          </Button>
          {!isNew && (
            <ConfirmButton
              block
              onConfirm={remove}
              confirmLabel={setCount > 0 ? 'Tap again to archive' : 'Tap again to delete'}
            >
              {setCount > 0 ? 'Archive exercise' : 'Delete exercise'}
            </ConfirmButton>
          )}
        </Stack>
      </form>
    </>
  )
}
