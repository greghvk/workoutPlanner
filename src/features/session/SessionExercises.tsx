import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../data/db'
import {
  addExerciseToSession,
  removeExerciseFromSession,
  reorderSessionExercises,
} from '../../data/repos/sessions'
import type { Session, WorkoutItem } from '../../domain/model'
import { AddExercise } from '../../ui/components/AddExercise'
import { ErrorText } from '../../ui/components/Field'
import { Stack } from '../../ui/components/Stack'
import { useAction } from '../../ui/hooks/useAction'
import { ExerciseCard } from './ExerciseCard'

/** All exercises of a session as cards, plus a picker to add more. Used live and in history. */
export function SessionExercises({ session }: { session: Session }) {
  const { run, error } = useAction()
  const data = useLiveQuery(async () => {
    const [exercises, sets, workout] = await Promise.all([
      db.exercises.toArray(),
      db.sets.where('sessionId').equals(session.id).sortBy('order'),
      session.workoutId ? db.workouts.get(session.workoutId) : undefined,
    ])
    return { exercises, sets, workout }
  }, [session.id, session.workoutId])
  if (!data) return null

  const byId = new Map(data.exercises.map((e) => [e.id, e]))
  const targets = new Map<string, WorkoutItem>(
    (data.workout?.items ?? []).map((item) => [item.exerciseId, item]),
  )
  const ids = session.exerciseIds.filter((id) => byId.has(id))
  const available = data.exercises
    .filter((e) => !e.archived && !session.exerciseIds.includes(e.id))
    .sort((a, b) => a.name.localeCompare(b.name))

  const move = (index: number, by: -1 | 1) => {
    const next = [...ids]
    const [id] = next.splice(index, 1)
    next.splice(index + by, 0, id)
    run(() => reorderSessionExercises(session.id, next))
  }

  return (
    <Stack gap="var(--space-4)">
      {ids.map((id, index) => (
        <ExerciseCard
          key={id}
          session={session}
          exercise={byId.get(id)!}
          sets={data.sets.filter((s) => s.exerciseId === id)}
          target={targets.get(id)}
          isFirst={index === 0}
          isLast={index === ids.length - 1}
          onMove={(by) => move(index, by)}
          onRemove={() => run(() => removeExerciseFromSession(session.id, id))}
        />
      ))}
      <ErrorText>{error}</ErrorText>
      <AddExercise
        available={available}
        onAdd={(exercise) => run(() => addExerciseToSession(session.id, exercise.id))}
      />
    </Stack>
  )
}
