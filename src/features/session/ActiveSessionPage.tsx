import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { deleteSession, finishSession, getActiveSession } from '../../data/repos/sessions'
import { Button, ButtonLink, ConfirmButton } from '../../ui/components/Button'
import { ErrorText } from '../../ui/components/Field'
import { EmptyState } from '../../ui/components/List'
import { PageHeader } from '../../ui/components/PageHeader'
import { Stack } from '../../ui/components/Stack'
import { formatElapsed } from '../../ui/format'
import { useAction } from '../../ui/hooks/useAction'
import { useNow } from '../../ui/hooks/useNow'
import styles from './ActiveSessionPage.module.css'
import { SessionExercises } from './SessionExercises'
import { SessionNotes } from './SessionNotes'
import { SinceLastSet } from './SinceLastSet'

export function ActiveSessionPage() {
  const navigate = useNavigate()
  const now = useNow()
  const { run, error, pending } = useAction()
  const result = useLiveQuery(async () => ({ session: await getActiveSession() }), [])
  if (!result) return null
  const { session } = result

  if (!session) {
    return (
      <>
        <PageHeader title="Workout" />
        <EmptyState>
          <p>No workout in progress.</p>
          <ButtonLink to="/session/start" variant="primary">
            Start workout
          </ButtonLink>
        </EmptyState>
      </>
    )
  }

  async function finish() {
    const outcome = await run(() => finishSession(session!.id))
    if (outcome === 'finished') navigate(`/history/sessions/${session!.id}`, { replace: true })
    if (outcome === 'discarded') navigate('/', { replace: true })
  }

  async function discard() {
    await run(() => deleteSession(session!.id))
    navigate('/', { replace: true })
  }

  return (
    <>
      <PageHeader title={session.workoutName ?? 'Workout'} />
      <p className={styles.meta}>
        <span>In progress</span>
        <span className={styles.clock}>{formatElapsed(session.startedAt, now)}</span>
        <SinceLastSet sessionId={session.id} />
      </p>
      <Stack>
        <SessionExercises session={session} />
        <SessionNotes key={session.id} session={session} />
        <ErrorText>{error}</ErrorText>
        <Button variant="primary" size="large" block disabled={pending} onClick={finish}>
          Finish workout
        </Button>
        <ConfirmButton block onConfirm={discard} confirmLabel="Tap again to throw it away">
          Discard workout
        </ConfirmButton>
      </Stack>
    </>
  )
}
