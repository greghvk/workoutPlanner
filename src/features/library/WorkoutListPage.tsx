import { useLiveQuery } from 'dexie-react-hooks'
import { listWorkouts, setWorkoutArchived } from '../../data/repos/workouts'
import { Button, ButtonLink } from '../../ui/components/Button'
import { EmptyState, List, ListLink, SectionTitle } from '../../ui/components/List'
import { PageHeader } from '../../ui/components/PageHeader'
import { Stack } from '../../ui/components/Stack'

export function WorkoutListPage() {
  const workouts = useLiveQuery(() => listWorkouts({ includeArchived: true }), [])
  if (!workouts) return null

  const active = workouts.filter((w) => !w.archived)
  const archived = workouts.filter((w) => w.archived)

  return (
    <>
      <PageHeader title="Workouts" />
      <Stack>
        <ButtonLink to="/library/workouts/new" variant="primary" block>
          New workout
        </ButtonLink>

        {active.length === 0 ? (
          <EmptyState>
            <p>
              No workouts yet. A workout is a list of exercises with target sets and reps, like
              “Push Day” or “Left.”
            </p>
          </EmptyState>
        ) : (
          <List label="Workouts">
            {active.map((w) => (
              <ListLink
                key={w.id}
                to={`/library/workouts/${w.id}`}
                title={w.name}
                meta={`${w.items.length} ${w.items.length === 1 ? 'exercise' : 'exercises'}`}
              />
            ))}
          </List>
        )}

        {archived.length > 0 && (
          <section>
            <SectionTitle>Archived</SectionTitle>
            <Stack gap="var(--space-2)">
              {archived.map((w) => (
                <div
                  key={w.id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <span style={{ color: 'var(--color-text-muted)' }}>{w.name}</span>
                  <Button size="small" onClick={() => setWorkoutArchived(w.id, false)}>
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
