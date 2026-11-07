import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router'
import { deleteSession, finishSession, getActiveSession } from '../../data/repos/sessions'
import { Button, ButtonLink, ConfirmButton } from '../../ui/components/Button'
import { ErrorText } from '../../ui/components/Field'
import { EmptyState } from '../../ui/components/List'
import { PageHeader } from '../../ui/components/PageHeader'
import { RevealBar } from '../../ui/components/RevealBar'
import { Stack } from '../../ui/components/Stack'
import { formatElapsed } from '../../ui/format'
import { useAction } from '../../ui/hooks/useAction'
import { useInView } from '../../ui/hooks/useInView'
import { useNow } from '../../ui/hooks/useNow'
import { useScrollDirection } from '../../ui/hooks/useScrollDirection'
import styles from './ActiveSessionPage.module.css'
import { SessionExercises } from './SessionExercises'
import { SessionNotes } from './SessionNotes'
import { SinceLastSet } from './SinceLastSet'

export function ActiveSessionPage() {
  const navigate = useNavigate()
  const now = useNow()
  const { run, error, pending } = useAction()
  // Back slides in when scrolling up and Finish when scrolling down, unless the originals are on screen.
  const direction = useScrollDirection()
  const [headerRef, headerInView] = useInView<HTMLDivElement>()
  const [finishRef, finishInView] = useInView<HTMLDivElement>()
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
    if (outcome) navigate('/', { replace: true })
  }

  async function discard() {
    await run(() => deleteSession(session!.id))
    navigate('/', { replace: true })
  }

  const clocks = (
    <>
      <span className={styles.clock}>{formatElapsed(session.startedAt, now)}</span>
      <SinceLastSet sessionId={session.id} />
    </>
  )

  return (
    <>
      <RevealBar edge="top" label="Pinned header" shown={direction === 'up' && !headerInView}>
        <Link to="/" className={styles.back}>
          ← Back
        </Link>
        <span className={styles.barTitle}>{session.workoutName ?? 'Workout'}</span>
      </RevealBar>
      <div ref={headerRef}>
        <PageHeader title={session.workoutName ?? 'Workout'} />
      </div>
      <p className={styles.meta}>
        <span>In progress</span>
        {clocks}
      </p>
      <Stack>
        <SessionExercises session={session} />
        <SessionNotes key={session.id} session={session} />
        <ErrorText>{error}</ErrorText>
        <div ref={finishRef}>
          <Button variant="primary" size="large" block disabled={pending} onClick={finish}>
            Finish workout
          </Button>
        </div>
        <ConfirmButton block onConfirm={discard} confirmLabel="Tap again to throw it away">
          Discard workout
        </ConfirmButton>
      </Stack>
      <RevealBar edge="bottom" label="Pinned finish" shown={direction === 'down' && !finishInView}>
        <span className={styles.barMeta}>{clocks}</span>
        <ConfirmButton onConfirm={discard} confirmLabel="Sure?" disabled={pending}>
          Discard
        </ConfirmButton>
        <Button variant="primary" disabled={pending} onClick={finish}>
          Finish
        </Button>
      </RevealBar>
    </>
  )
}
