import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { db } from '../../data/db'
import { createExercise, listExercises } from '../../data/repos/exercises'
import { createWorkout, deleteWorkout, getWorkout, updateWorkout } from '../../data/repos/workouts'
import type { Exercise, ExerciseType, ID, Workout, WorkoutItem } from '../../domain/model'
import { Button, ConfirmButton } from '../../ui/components/Button'
import { ErrorText, SelectField, Stepper, TextField } from '../../ui/components/Field'
import { SectionTitle } from '../../ui/components/List'
import { PageHeader } from '../../ui/components/PageHeader'
import { Stack } from '../../ui/components/Stack'
import { EXERCISE_TYPE_LABELS, parseNumber } from '../../ui/format'
import { useAction } from '../../ui/hooks/useAction'
import styles from './WorkoutEditPage.module.css'

/** Form state for one exercise in the workout; numbers stay as typed text until saved. */
type DraftItem = { exerciseId: ID; sets: string; repMin: string; repMax: string; targetSec: string }

const str = (n: number | undefined) => (n === undefined ? '' : String(n))

function toDraft(item: WorkoutItem): DraftItem {
  return {
    exerciseId: item.exerciseId,
    sets: str(item.sets),
    repMin: str(item.repMin),
    repMax: str(item.repMax),
    targetSec: str(item.targetSec),
  }
}

function fromDraft(draft: DraftItem): WorkoutItem {
  const item: WorkoutItem = { exerciseId: draft.exerciseId, sets: parseNumber(draft.sets) ?? 0 }
  const repMin = parseNumber(draft.repMin)
  const repMax = parseNumber(draft.repMax)
  const targetSec = parseNumber(draft.targetSec)
  if (repMin !== undefined) item.repMin = repMin
  if (repMax !== undefined) item.repMax = repMax
  if (targetSec !== undefined) item.targetSec = targetSec
  return item
}

function newDraft(exercise: Exercise): DraftItem {
  return exercise.type === 'time'
    ? { exerciseId: exercise.id, sets: '3', repMin: '', repMax: '', targetSec: '60' }
    : { exerciseId: exercise.id, sets: '3', repMin: '8', repMax: '12', targetSec: '' }
}

export function WorkoutEditPage() {
  const { id = 'new' } = useParams()
  const isNew = id === 'new'

  const loaded = useLiveQuery(async () => {
    const exercises = await listExercises({ includeArchived: true })
    if (isNew) return { exercises, workout: undefined, used: false }
    const workout = await getWorkout(id)
    const used = (await db.sessions.where('workoutId').equals(id).count()) > 0
    return { exercises, workout, used }
  }, [id, isNew])

  if (!loaded) return null
  if (!isNew && !loaded.workout) {
    return <PageHeader title="Workout not found" backTo="/library/workouts" />
  }
  return (
    <WorkoutForm
      key={id}
      id={id}
      workout={loaded.workout}
      exercises={loaded.exercises}
      used={loaded.used}
    />
  )
}

function WorkoutForm({
  id,
  workout,
  exercises,
  used,
}: {
  id: ID
  workout: Workout | undefined
  exercises: Exercise[]
  used: boolean
}) {
  const isNew = workout === undefined
  const navigate = useNavigate()
  const { run, error, pending } = useAction()
  const quickAdd = useAction()
  const [name, setName] = useState(workout?.name ?? '')
  const [items, setItems] = useState<DraftItem[]>(() => workout?.items.map(toDraft) ?? [])
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState<ExerciseType>('weight_reps')

  const byId = new Map(exercises.map((e) => [e.id, e]))
  const available = exercises.filter(
    (e) => !e.archived && !items.some((item) => item.exerciseId === e.id),
  )

  const updateItem = (index: number, patch: Partial<DraftItem>) =>
    setItems((list) => list.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  const move = (index: number, by: -1 | 1) =>
    setItems((list) => {
      const next = [...list]
      const [item] = next.splice(index, 1)
      next.splice(index + by, 0, item)
      return next
    })
  const removeItem = (index: number) => setItems((list) => list.filter((_, i) => i !== index))

  function addExisting(exerciseId: string) {
    const exercise = byId.get(exerciseId)
    if (exercise) setItems((list) => [...list, newDraft(exercise)])
  }

  async function addNew() {
    const created = await quickAdd.run(() => createExercise({ name: newName, type: newType }))
    if (created) {
      setItems((list) => [...list, newDraft(created)])
      setNewName('')
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    const input = { name, items: items.map(fromDraft) }
    const saved = await run(() => (isNew ? createWorkout(input) : updateWorkout(id, input)))
    if (saved) navigate('/library/workouts')
  }

  async function remove() {
    if (await run(() => deleteWorkout(id))) navigate('/library/workouts')
  }

  return (
    <>
      <PageHeader title={isNew ? 'New workout' : 'Edit workout'} backTo="/library/workouts" />
      <form onSubmit={save}>
        <Stack>
          <TextField
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Push Day"
            maxLength={60}
          />

          <section aria-label="Exercises in this workout">
            <SectionTitle>Exercises</SectionTitle>
            <Stack gap="var(--space-3)">
              {items.map((item, index) => {
                const exercise = byId.get(item.exerciseId)
                if (!exercise) return null
                return (
                  <div key={item.exerciseId} className={styles.item}>
                    <div className={styles.itemHead}>
                      <span className={styles.itemName}>{exercise.name}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Move ${exercise.name} up`}
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                      >
                        ↑
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Move ${exercise.name} down`}
                        disabled={index === items.length - 1}
                        onClick={() => move(index, 1)}
                      >
                        ↓
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove ${exercise.name}`}
                        onClick={() => removeItem(index)}
                      >
                        ×
                      </Button>
                    </div>
                    <div className={styles.itemFields}>
                      <Stepper
                        label="Sets"
                        value={item.sets}
                        step={1}
                        min={1}
                        onChange={(sets) => updateItem(index, { sets })}
                      />
                      {exercise.type === 'time' ? (
                        <Stepper
                          label="Target sec"
                          value={item.targetSec}
                          step={5}
                          min={1}
                          onChange={(targetSec) => updateItem(index, { targetSec })}
                        />
                      ) : (
                        <>
                          <Stepper
                            label="Min reps"
                            value={item.repMin}
                            step={1}
                            min={1}
                            onChange={(repMin) => updateItem(index, { repMin })}
                          />
                          <Stepper
                            label="Max reps"
                            value={item.repMax}
                            step={1}
                            min={1}
                            onChange={(repMax) => updateItem(index, { repMax })}
                          />
                        </>
                      )}
                    </div>
                  </div>
                )
              })}

              <div className={styles.addBox}>
                {available.length > 0 && (
                  <SelectField
                    label="Add an exercise"
                    value=""
                    onChange={(e) => addExisting(e.target.value)}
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
                  label="Or create a new one"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Exercise name"
                  maxLength={60}
                />
                <SelectField
                  label="Its type"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as ExerciseType)}
                >
                  {Object.entries(EXERCISE_TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </SelectField>
                <ErrorText>{quickAdd.error}</ErrorText>
                <Button onClick={addNew} disabled={newName.trim() === '' || quickAdd.pending}>
                  Create and add
                </Button>
              </div>
            </Stack>
          </section>

          <ErrorText>{error}</ErrorText>
          <Button type="submit" variant="primary" size="large" block disabled={pending}>
            {isNew ? 'Create workout' : 'Save'}
          </Button>
          {!isNew && (
            <ConfirmButton
              block
              onConfirm={remove}
              confirmLabel={used ? 'Tap again to archive' : 'Tap again to delete'}
            >
              {used ? 'Archive workout' : 'Delete workout'}
            </ConfirmButton>
          )}
        </Stack>
      </form>
    </>
  )
}
