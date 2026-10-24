import type { SetEntry } from '../../domain/model'
import styles from './SetNotes.module.css'

/** The notes on a session's sets for one exercise, numbered by set. Nothing if there are none. */
export function SetNotes({ sets }: { sets: SetEntry[] }) {
  const notes = sets.flatMap((set, index) => (set.note ? [{ number: index + 1, set }] : []))
  if (notes.length === 0) return null
  return (
    <ul className={styles.notes} aria-label="Set notes">
      {notes.map(({ number, set }) => (
        <li key={set.id}>
          <span className={styles.number}>Set {number}</span> {set.note}
        </li>
      ))}
    </ul>
  )
}
