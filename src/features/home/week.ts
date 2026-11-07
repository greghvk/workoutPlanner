import { addDays, weekOf } from '../../domain/dates'
import type { Exercise, ID, LocalDate, Session, SetEntry } from '../../domain/model'

/** One finished workout on a day, for the overview that unfolds under the day's row. */
export type DayWorkout = {
  session: Session
  name: string
  exercises: { exercise: Exercise; sets: SetEntry[] }[]
}

export type WeekRow = {
  date: LocalDate
  status: 'done' | 'rest' | 'today' | 'upcoming'
  /** What was trained, e.g. "Push Day + Left." or exercise names for an empty-template workout. */
  label: string
  setCount: number
  workouts: DayWorkout[]
}

/** Monday to Sunday of the week `offset` weeks from the one containing `today` (-1 = last week). */
export function weekAt(today: LocalDate, offset: number): LocalDate[] {
  return weekOf(addDays(today, offset * 7))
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
  exercises: Map<ID, Exercise>,
): WeekRow[] {
  return days.map((date) => {
    const sessionsThatDay = sessions.filter((s) => s.date === date && s.endedAt !== undefined)
    const ids = new Set(sessionsThatDay.map((s) => s.id))
    const setsThatDay = sets.filter((s) => ids.has(s.sessionId))
    if (setsThatDay.length > 0) {
      const workouts = sessionsThatDay
        .map((session) => dayWorkout(session, setsThatDay, exercises))
        .filter((w) => w.exercises.length > 0)
      return {
        date,
        status: 'done',
        label: [...new Set(workouts.map((w) => w.name))].join(' + '),
        setCount: setsThatDay.length,
        workouts,
      }
    }
    if (date < today) return { date, status: 'rest', label: 'Rest.', setCount: 0, workouts: [] }
    if (date === today) return { date, status: 'today', label: 'Today.', setCount: 0, workouts: [] }
    return { date, status: 'upcoming', label: '', setCount: 0, workouts: [] }
  })
}

/**
 * A session's sets grouped by exercise, in the session's exercise order. Named after its template,
 * or after what was trained for an empty workout.
 */
function dayWorkout(session: Session, sets: SetEntry[], exercises: Map<ID, Exercise>): DayWorkout {
  const own = sets.filter((s) => s.sessionId === session.id).sort((a, b) => a.order - b.order)
  const trained = [...new Set([...session.exerciseIds, ...own.map((s) => s.exerciseId)])]
  const groups = trained.flatMap((id) => {
    const exercise = exercises.get(id)
    const exerciseSets = own.filter((s) => s.exerciseId === id)
    return exercise && exerciseSets.length > 0 ? [{ exercise, sets: exerciseSets }] : []
  })
  return {
    session,
    name: session.workoutName ?? groups.map((g) => g.exercise.name).join(' & '),
    exercises: groups,
  }
}
