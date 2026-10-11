import { useLiveQuery } from 'dexie-react-hooks'
import { listExercises, setExerciseArchived } from '../../data/repos/exercises'
import { Button, ButtonLink } from '../../ui/components/Button'
import { ErrorText } from '../../ui/components/Field'
import { EmptyState, List, ListLink, SectionTitle } from '../../ui/components/List'
import { PageHeader } from '../../ui/components/PageHeader'
import { Stack } from '../../ui/components/Stack'
import { EXERCISE_TYPE_LABELS } from '../../ui/format'
import { useAction } from '../../ui/hooks/useAction'

export function ExerciseListPage() {
  const exercises = useLiveQuery(() => listExercises({ includeArchived: true }), [])
  const { run, error } = useAction()
  if (!exercises) return null

  const active = exercises.filter((e) => !e.archived)
  const archived = exercises.filter((e) => e.archived)

  return (
    <>
      <PageHeader title="Exercises" />
      <Stack>
        <ButtonLink to="/library/exercises/new" variant="primary" block>
          New exercise
        </ButtonLink>

        {active.length === 0 ? (
          <EmptyState>
            <p>No exercises yet. Add the lifts you do, like Bench Press or Pull-ups.</p>
          </EmptyState>
        ) : (
          <List label="Exercises">
            {active.map((e) => (
              <ListLink
                key={e.id}
                to={`/library/exercises/${e.id}`}
                title={e.name}
                meta={EXERCISE_TYPE_LABELS[e.type]}
              />
            ))}
          </List>
        )}

        {archived.length > 0 && (
          <section>
            <SectionTitle>Archived</SectionTitle>
            <ErrorText>{error}</ErrorText>
            <Stack gap="var(--space-2)">
              {archived.map((e) => (
                <div
                  key={e.id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <span style={{ color: 'var(--color-text-muted)' }}>{e.name}</span>
                  <Button size="small" onClick={() => run(() => setExerciseArchived(e.id, false))}>
                    Restore
                  </Button>
                </div>
              ))}
            </Stack>
          </section>
        )}
      </Stack>
    </>
  )
}
