import type { ID, LocalDate, Session, SetEntry } from '../../domain/model'

export type WeekRow = {
  date: LocalDate
  status: 'done' | 'rest' | 'today' | 'upcoming'
  /** What was trained, e.g. "Push Day + Left." or exercise names for an empty-template workout. */
  label: string
  setCount: number
}

/**
 * One row per day of the week for the bro-split poster: what was trained, or REST. for a past
 * day without a workout. Only finished sessions count.
 */
export function weekRows(
  days: LocalDate[],
  today: LocalDate,
  sessions: Session[],
  sets: SetEntry[],
  exerciseNames: Map<ID, string>,
): WeekRow[] {
  return days.map((date) => {
    const sessionsThatDay = sessions.filter((s) => s.date === date && s.endedAt !== undefined)
    const ids = new Set(sessionsThatDay.map((s) => s.id))
    const setsThatDay = sets.filter((s) => ids.has(s.sessionId))
    if (setsThatDay.length > 0) {
      const names = sessionsThatDay.map((s) => {
        if (s.workoutName) return s.workoutName
        const trained = [
          ...new Set(setsThatDay.filter((x) => x.sessionId === s.id).map((x) => x.exerciseId)),
        ]
        return trained
          .map((id) => exerciseNames.get(id) ?? '')
          .filter(Boolean)
          .join(' & ')
      })
      return {
        date,
        status: 'done',
        label: [...new Set(names)].join(' + '),
        setCount: setsThatDay.length,
      }
    }
    if (date < today) return { date, status: 'rest', label: 'Rest.', setCount: 0 }
    if (date === today) return { date, status: 'today', label: 'Today.', setCount: 0 }
    return { date, status: 'upcoming', label: '', setCount: 0 }
  })
}
