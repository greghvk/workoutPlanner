import { useLiveQuery } from 'dexie-react-hooks'
import { lastSetLoggedAt } from '../../data/repos/sets'
import type { ID } from '../../domain/model'
import { formatClock } from '../../ui/format'
import { useNow } from '../../ui/hooks/useNow'
import styles from './ActiveSessionPage.module.css'

/**
 * How long since the last set in this session was logged, counting up every second, to pace rest.
 * Kept in its own component so the per-second tick doesn't re-render the whole workout.
 */
export function SinceLastSet({ sessionId }: { sessionId: ID }) {
  const now = useNow(1000)
  const lastAt = useLiveQuery(() => lastSetLoggedAt(sessionId), [sessionId])
  if (lastAt === undefined) return null
  return (
    <span>
      Last set <span className={styles.clock}>{formatClock((now - lastAt) / 1000)}</span>
    </span>
  )
}
