import { useLiveQuery } from 'dexie-react-hooks'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { deleteSession, getSession } from '../../data/repos/sessions'
import { ConfirmButton } from '../../ui/components/Button'
import { PageHeader } from '../../ui/components/PageHeader'
import { Stack } from '../../ui/components/Stack'
import { formatDay, formatElapsed } from '../../ui/format'
import { SessionExercises } from '../session/SessionExercises'
import { SessionNotes } from '../session/SessionNotes'
import styles from './HistoryPage.module.css'

const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

/** A finished workout, fully editable: sets, exercises and notes. */
export function SessionDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  // Opened from the home page's week overview: Back returns there instead of to History.
  const state: unknown = useLocation().state
  const back =
    state && typeof state === 'object' && 'back' in state && typeof state.back === 'string'
      ? state.back
      : '/history'
  const result = useLiveQuery(async () => ({ session: await getSession(id) }), [id])
  if (!result) return null
  const { session } = result
  if (!session) return <PageHeader title="Workout not found" backTo="/history" />
  if (session.endedAt === undefined) return <Navigate to="/session/active" replace />

  return (
    <>
      <PageHeader title={session.workoutName ?? 'Workout'} backTo={back} />
      <p className={styles.meta}>
        <span>{formatDay(session.date)}</span>
        <span>{timeFormat.format(session.startedAt)}</span>
        <span>{formatElapsed(session.startedAt, session.endedAt)}</span>
      </p>
      <Stack>
        <SessionExercises session={session} />
        <SessionNotes key={session.id} session={session} />
        <ConfirmButton
          block
          onConfirm={async () => {
            await deleteSession(session.id)
            navigate('/history', { replace: true })
          }}
          confirmLabel="Tap again to delete for good"
        >
          Delete workout
        </ConfirmButton>
      </Stack>
    </>
  )
}
