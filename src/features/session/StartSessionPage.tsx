import { useLiveQuery } from 'dexie-react-hooks'
import { Navigate, useNavigate } from 'react-router'
import { listExercises } from '../../data/repos/exercises'
import { getActiveSession, startSession } from '../../data/repos/sessions'
import { listWorkouts } from '../../data/repos/workouts'
import { Button, ButtonLink } from '../../ui/components/Button'
import { ErrorText } from '../../ui/components/Field'
import { EmptyState, SectionTitle } from '../../ui/components/List'
import { PageHeader } from '../../ui/components/PageHeader'
import { Stack } from '../../ui/components/Stack'
import { useAction } from '../../ui/hooks/useAction'
import styles from './StartSessionPage.module.css'

export function StartSessionPage() {
  const navigate = useNavigate()
  const { run, error, pending } = useAction()
  const data = useLiveQuery(async () => {
    const [active, workouts, exercises] = await Promise.all([
      getActiveSession(),
      listWorkouts(),
      listExercises({ includeArchived: true }),
    ])
    return { active, workouts, exercises }
  }, [])
  if (!data) return null
  if (data.active) return <Navigate to="/session/active" replace />

  const names = new Map(data.exercises.map((e) => [e.id, e.name]))
  const start = async (workoutId?: string) => {
    if (await run(() => startSession({ workoutId }))) navigate('/session/active')
  }

  return (
    <>
      <PageHeader title="Start workout" />
      <Stack>
        <ErrorText>{error}</ErrorText>
        {data.workouts.length > 0 ? (
          <section>
            <SectionTitle>Pick a workout</SectionTitle>
            <Stack gap="var(--space-2)">
              {data.workouts.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className={styles.workout}
                  disabled={pending}
                  onClick={() => start(w.id)}
                >
                  <span className={styles.workoutName}>{w.name}</span>
                  <span className={styles.workoutMeta}>
                    {w.items.map((item) => names.get(item.exerciseId)).join(' · ') ||
                      'No exercises'}
                  </span>
                </button>
              ))}
            </Stack>
          </section>
        ) : (
          <EmptyState>
            <p>No workouts yet. Set one up, or just start and add exercises as you go.</p>
            <ButtonLink to="/library/workouts/new">Create a workout</ButtonLink>
          </EmptyState>
        )}
        <Button size="large" block disabled={pending} onClick={() => start()}>
          Empty workout
        </Button>
      </Stack>
    </>
  )
}
