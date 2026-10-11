import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useSearchParams } from 'react-router'
import { db } from '../../data/db'
import { listPersonalRecords } from '../../data/repos/records'
import { listSessions } from '../../data/repos/sessions'
import { ButtonLink } from '../../ui/components/Button'
import { EmptyState, List, ListLink } from '../../ui/components/List'
import { PageHeader } from '../../ui/components/PageHeader'
import { Segmented } from '../../ui/components/Segmented'
import { Stack } from '../../ui/components/Stack'
import { EXERCISE_TYPE_LABELS, formatDay, formatElapsed } from '../../ui/format'
import styles from './HistoryPage.module.css'

const TABS = [
  { value: 'sessions', label: 'Workouts' },
  { value: 'exercises', label: 'Exercises' },
  { value: 'weight', label: 'Weight' },
] as const
type Tab = (typeof TABS)[number]['value']

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function HistoryPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const tab: Tab = params.get('tab') === 'exercises' ? 'exercises' : 'sessions'

  return (
    <>
      <PageHeader title="History" />
      <Stack>
        <Segmented
          label="Show"
          options={TABS}
          value={tab}
          onChange={(next) => {
            if (next === 'weight') return navigate('/weight')
            setParams(next === 'sessions' ? {} : { tab: next }, { replace: true })
          }}
        />
        {tab === 'sessions' ? <SessionList /> : <ExerciseList />}
      </Stack>
    </>
  )
}

function SessionList() {
  const data = useLiveQuery(async () => {
    const [sessions, sets, records] = await Promise.all([
      listSessions(),
      db.sets.toArray(),
      listPersonalRecords(),
    ])
    return { sessions, sets, records }
  }, [])
  if (!data) return null
  if (data.sessions.length === 0) {
    return (
      <EmptyState>
        <p>No finished workouts yet. Destruction starts with one set.</p>
        <ButtonLink to="/session/start" variant="primary">
          Start workout
        </ButtonLink>
      </EmptyState>
    )
  }

  const setCount = new Map<string, number>()
  const exerciseCount = new Map<string, Set<string>>()
  for (const set of data.sets) {
    setCount.set(set.sessionId, (setCount.get(set.sessionId) ?? 0) + 1)
    if (!exerciseCount.has(set.sessionId)) exerciseCount.set(set.sessionId, new Set())
    exerciseCount.get(set.sessionId)!.add(set.exerciseId)
  }
  const prCount = new Map<string, number>()
  for (const r of data.records) prCount.set(r.session.id, (prCount.get(r.session.id) ?? 0) + 1)

  return (
    <List label="Workouts">
      {data.sessions.map((s) => {
        const prs = prCount.get(s.id) ?? 0
        return (
          <ListLink
            key={s.id}
            to={`/history/sessions/${s.id}`}
            title={s.workoutName ?? 'Workout'}
            meta={[
              formatDay(s.date),
              plural(exerciseCount.get(s.id)?.size ?? 0, 'exercise'),
              plural(setCount.get(s.id) ?? 0, 'set'),
              s.endedAt ? formatElapsed(s.startedAt, s.endedAt) : '',
            ]
              .filter(Boolean)
              .join(' · ')}
            trailing={
              prs > 0 ? <span className={styles.prBadge}>{plural(prs, 'PR')}</span> : undefined
            }
          />
        )
      })}
    </List>
  )
}

function ExerciseList() {
  const data = useLiveQuery(async () => {
    const [exercises, sets, sessions] = await Promise.all([
      db.exercises.toArray(),
      db.sets.toArray(),
      db.sessions.toArray(),
    ])
    return { exercises, sets, sessions }
  }, [])
  if (!data) return null

  const dateOf = new Map(data.sessions.map((s) => [s.id, s.date]))
  const stats = new Map<string, { sessions: Set<string>; last: string }>()
  for (const set of data.sets) {
    const date = dateOf.get(set.sessionId)
    if (!date) continue
    const stat = stats.get(set.exerciseId) ?? { sessions: new Set(), last: date }
    stat.sessions.add(set.sessionId)
    if (date > stat.last) stat.last = date
    stats.set(set.exerciseId, stat)
  }
  const done = data.exercises
    .filter((e) => stats.has(e.id))
    .sort((a, b) => stats.get(b.id)!.last.localeCompare(stats.get(a.id)!.last))

  if (done.length === 0) {
    return (
      <EmptyState>
        <p>Exercises show up here once you’ve logged a set.</p>
      </EmptyState>
    )
  }
  return (
    <List label="Exercises">
      {done.map((e) => {
        const stat = stats.get(e.id)!
        return (
          <ListLink
            key={e.id}
            to={`/history/exercises/${e.id}`}
            title={e.name}
            meta={`${EXERCISE_TYPE_LABELS[e.type]} · ${plural(stat.sessions.size, 'session')} · last ${formatDay(stat.last)}`}
          />
        )
      })}
    </List>
  )
}
