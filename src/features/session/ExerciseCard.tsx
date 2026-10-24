import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { addSet, deleteSet, exerciseHistory, updateSet, type SetInput } from '../../data/repos/sets'
import { suggestNextSet } from '../../domain/prefill'
import { findPersonalRecords } from '../../domain/records'
import type { Exercise, Session, SetEntry, SetValues, WorkoutItem } from '../../domain/model'
import { Button, ConfirmButton } from '../../ui/components/Button'
import { ErrorText } from '../../ui/components/Field'
import { formatDay, formatDuration, formatSet } from '../../ui/format'
import { useAction } from '../../ui/hooks/useAction'
import styles from './ExerciseCard.module.css'
import { fromDraft, toDraft } from './setDraft'
import { SetFields, SetNoteField } from './SetFields'
import { SetNotes } from './SetNotes'

/** Target in the poster's style: "3 sets | 8–12 reps", "3 sets | 1:00". */
function targetText(exercise: Exercise, target: WorkoutItem | undefined): string | undefined {
  if (!target) return undefined
  const sets = `${target.sets} ${target.sets === 1 ? 'set' : 'sets'}`
  if (exercise.type === 'time') {
    return target.targetSec ? `${sets} | ${formatDuration(target.targetSec)}` : sets
  }
  const { repMin, repMax } = target
  const reps =
    repMin !== undefined && repMax !== undefined && repMin !== repMax
      ? `${repMin}–${repMax}`
      : (repMin ?? repMax)
  return reps !== undefined ? `${sets} | ${reps} reps` : sets
}

/**
 * One exercise within a session: what you did last time, the sets logged so far (tap one to edit),
 * and inputs for the next set, prefilled from history.
 */
export function ExerciseCard({
  session,
  exercise,
  sets,
  target,
  isFirst,
  isLast,
  onMove,
  onRemove,
}: {
  session: Session
  exercise: Exercise
  sets: SetEntry[]
  target?: WorkoutItem
  isFirst: boolean
  isLast: boolean
  onMove: (by: -1 | 1) => void
  onRemove: () => void
}) {
  const history = useLiveQuery(() => exerciseHistory(exercise.id), [exercise.id])
  const [editingId, setEditingId] = useState<string>()

  const prIds = new Set(
    findPersonalRecords(
      exercise.type,
      (history ?? []).map((h) => ({ sessionId: h.session.id, sets: h.sets })),
    ).map((record) => record.set.id),
  )
  const previous = (history ?? [])
    .filter((h) => h.session.id !== session.id && h.session.startedAt < session.startedAt)
    .reverse()
    .slice(0, 3)
  const targetLine = targetText(exercise, target)

  return (
    <section className={styles.card} aria-label={exercise.name}>
      <div className={styles.head}>
        <div className={styles.titles}>
          <h2 className={styles.name}>{exercise.name}</h2>
          {targetLine && <span className={styles.target}>{targetLine}</span>}
        </div>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Move ${exercise.name} up`}
          disabled={isFirst}
          onClick={() => onMove(-1)}
        >
          ↑
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Move ${exercise.name} down`}
          disabled={isLast}
          onClick={() => onMove(1)}
        >
          ↓
        </Button>
        {sets.length === 0 && (
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Remove ${exercise.name}`}
            onClick={onRemove}
          >
            ×
          </Button>
        )}
      </div>

      {previous.length > 0 && (
        <div className={styles.previous} aria-label="Previous sessions">
          <span className={styles.previousLabel}>Previously</span>
          {previous.map(({ session: s, sets: prevSets }) => (
            <div key={s.id} className={styles.previousRow}>
              <span className={styles.previousDate}>{formatDay(s.date)}</span>
              <div className={styles.previousSets}>
                {prevSets.map((set) => formatSet(exercise.type, set)).join(', ')}
                <SetNotes sets={prevSets} />
              </div>
            </div>
          ))}
        </div>
      )}

      {sets.length > 0 && (
        <ol className={styles.sets} aria-label={`${exercise.name} sets`}>
          {sets.map((set, index) =>
            editingId === set.id ? (
              <li key={set.id}>
                <SetEditor exercise={exercise} set={set} onDone={() => setEditingId(undefined)} />
              </li>
            ) : (
              <li key={set.id}>
                <button
                  type="button"
                  className={styles.setRow}
                  onClick={() => setEditingId(set.id)}
                  aria-label={`Set ${index + 1}: ${formatSet(exercise.type, set)}${prIds.has(set.id) ? ', personal record' : ''}${set.note ? `. Note: ${set.note}` : ''}. Tap to edit.`}
                >
                  <span className={styles.setNumber}>{index + 1}</span>
                  <span className={styles.setValue}>{formatSet(exercise.type, set)}</span>
                  {prIds.has(set.id) && <span className={styles.pr}>PR</span>}
                  {set.note && <span className={styles.setNote}>{set.note}</span>}
                </button>
              </li>
            ),
          )}
        </ol>
      )}

      {history && (
        <NextSet
          // Only remount when the history to prefill from changes, never while typing.
          key={previous[0]?.session.id ?? 'none'}
          exercise={exercise}
          initial={suggestNextSet(previous[0]?.sets ?? [], sets, target)}
          onLog={(input) => addSet(session.id, exercise.id, input)}
          nextAfter={(logged) => suggestNextSet(previous[0]?.sets ?? [], [...sets, logged], target)}
        />
      )}

      {sets.length > 0 && (
        <ConfirmButton size="small" onConfirm={onRemove} confirmLabel="Tap again to remove">
          Remove exercise and its sets
        </ConfirmButton>
      )}
    </section>
  )
}

function NextSet({
  exercise,
  initial,
  onLog,
  nextAfter,
}: {
  exercise: Exercise
  initial: SetValues
  onLog: (input: SetInput) => Promise<SetEntry>
  nextAfter: (logged: SetEntry) => SetValues
}) {
  const [draft, setDraft] = useState(() => toDraft(initial))
  // Counts logged sets, so the note field collapses again for the next set.
  const [loggedCount, setLoggedCount] = useState(0)
  const { run, error, pending } = useAction()

  async function log() {
    const logged = await run(() => onLog(fromDraft(draft)))
    if (logged) {
      setDraft(toDraft(nextAfter(logged)))
      setLoggedCount((n) => n + 1)
    }
  }

  return (
    // Disabled while saving, so typing can't race the reset to the next suggestion.
    <fieldset className={styles.editor} disabled={pending}>
      <SetFields type={exercise.type} draft={draft} onChange={setDraft} />
      <SetNoteField
        key={loggedCount}
        collapsible
        value={draft.note}
        onChange={(note) => setDraft({ ...draft, note })}
      />
      <ErrorText>{error}</ErrorText>
      <Button variant="primary" block onClick={log}>
        Log set
      </Button>
    </fieldset>
  )
}

function SetEditor({
  exercise,
  set,
  onDone,
}: {
  exercise: Exercise
  set: SetEntry
  onDone: () => void
}) {
  const [draft, setDraft] = useState(() => toDraft(set))
  const { run, error, pending } = useAction()
  return (
    <fieldset className={styles.editor} aria-label="Edit set" disabled={pending}>
      <SetFields type={exercise.type} draft={draft} onChange={setDraft} />
      <SetNoteField value={draft.note} onChange={(note) => setDraft({ ...draft, note })} />
      <ErrorText>{error}</ErrorText>
      <div className={styles.actions}>
        <Button
          variant="primary"
          onClick={async () => {
            if (await run(() => updateSet(set.id, fromDraft(draft)))) onDone()
          }}
        >
          Save
        </Button>
        <Button onClick={onDone}>Cancel</Button>
        <ConfirmButton
          onConfirm={async () => {
            await run(() => deleteSet(set.id))
            onDone()
          }}
          confirmLabel="Sure?"
        >
          Delete
        </ConfirmButton>
      </div>
    </fieldset>
  )
}
