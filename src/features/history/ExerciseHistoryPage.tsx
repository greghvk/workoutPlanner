import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router'
import { getExercise } from '../../data/repos/exercises'
import { exerciseHistory } from '../../data/repos/sets'
import { dayNumberOf, fromDayNumber } from '../../domain/dates'
import { findPersonalRecords, sessionBest } from '../../domain/records'
import { LineChart } from '../../ui/chart/LineChart'
import { EmptyState, SectionTitle } from '../../ui/components/List'
import { PageHeader } from '../../ui/components/PageHeader'
import { Stack } from '../../ui/components/Stack'
import { BEST_LABELS, formatBest, formatDay, formatSet } from '../../ui/format'
import { SetNotes } from '../session/SetNotes'
import styles from './HistoryPage.module.css'

export function ExerciseHistoryPage() {
  const { id = '' } = useParams()
  const data = useLiveQuery(async () => {
    const [exercise, history] = await Promise.all([getExercise(id), exerciseHistory(id)])
    return { exercise, history }
  }, [id])
  if (!data) return null
  const { exercise, history } = data
  if (!exercise) return <PageHeader title="Exercise not found" backTo="/history?tab=exercises" />

  const prIds = new Set(
    findPersonalRecords(
      exercise.type,
      history.map((h) => ({ sessionId: h.session.id, sets: h.sets })),
    ).map((r) => r.set.id),
  )

  // One point per day: the best session that day.
  const bestByDay = new Map<number, number>()
  for (const { session, sets } of history) {
    const best = sessionBest(exercise.type, sets)
    if (best === undefined) continue
    const day = dayNumberOf(session.date)
    bestByDay.set(day, Math.max(best, bestByDay.get(day) ?? -Infinity))
  }
  const points = [...bestByDay.entries()].map(([x, y]) => ({ x, y })).sort((a, b) => a.x - b.x)
  const bestEver = points.length > 0 ? Math.max(...points.map((p) => p.y)) : undefined

  return (
    <>
      <PageHeader title={exercise.name} backTo="/history?tab=exercises" />
      <Stack gap="var(--space-8)">
        {bestEver === undefined ? (
          <EmptyState>
            <p>No sets logged for this exercise yet.</p>
          </EmptyState>
        ) : (
          <section aria-label="Progress">
            <Stack gap="var(--space-4)">
              <div className={styles.best}>
                <span className={styles.bestValue}>{formatBest(exercise.type, bestEver)}</span>
                <span className={styles.bestLabel}>Best ever · {BEST_LABELS[exercise.type]}</span>
              </div>
              {points.length > 1 && (
                <LineChart
                  points={points}
                  label={`${exercise.name}: ${BEST_LABELS[exercise.type]} per session`}
                  formatX={(x) => formatDay(fromDayNumber(x))}
                  formatY={(y) => formatBest(exercise.type, y)}
                  formatTick={(y) =>
                    exercise.type === 'time'
                      ? formatBest('time', y)
                      : String(Math.round(y * 10) / 10)
                  }
                />
              )}
            </Stack>
          </section>
        )}

        {history.length > 0 && (
          <section>
            <SectionTitle>Every session</SectionTitle>
            <Stack gap="var(--space-2)">
              {[...history].reverse().map(({ session, sets }) => (
                <div key={session.id} className={styles.sessionBlock}>
                  <div className={styles.sessionHead}>
                    <Link to={`/history/sessions/${session.id}`}>{formatDay(session.date)}</Link>
                    <span>{session.workoutName ?? 'Workout'}</span>
                  </div>
                  <div className={styles.setLine}>
                    {sets.map((set) => (
                      <span key={set.id} className={prIds.has(set.id) ? styles.setPr : undefined}>
                        {formatSet(exercise.type, set)}
                        {prIds.has(set.id) && ' PR'}
                      </span>
                    ))}
                  </div>
                  <SetNotes sets={sets} />
                </div>
              ))}
            </Stack>
          </section>
        )}
      </Stack>
    </>
  )
}
