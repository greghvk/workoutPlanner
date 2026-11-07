import { useLiveQuery } from 'dexie-react-hooks'
import { useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { db } from '../../data/db'
import { listSessionsBetween } from '../../data/repos/sessions'
import { parseLocalDate } from '../../domain/dates'
import type { LocalDate } from '../../domain/model'
import { formatSet, formatWeekRange } from '../../ui/format'
import { EDGE_SWIPE_PX } from '../../ui/hooks/useSwipeBack'
import styles from './HomePage.module.css'
import { weekAt, weekRows, type DayWorkout } from './week'

const weekdayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })

/**
 * A week as a bro-split poster. ‹ › or a sideways swipe move between weeks (never past this one);
 * the week shown is kept in the URL, so coming back from a workout returns to it. Tapping a
 * trained day unfolds what was done.
 */
export function WeekPoster({ today }: { today: LocalDate }) {
  const [params, setParams] = useSearchParams()
  const offset = Math.min(0, Math.trunc(Number(params.get('week')) || 0))
  const [openDay, setOpenDay] = useState<LocalDate>()
  const titleId = useId()
  const swipe = useRef<{ x: number; y: number }>(undefined)

  const days = weekAt(today, offset)
  const rows = useLiveQuery(async () => {
    const sessions = await listSessionsBetween(days[0], days[6])
    const [sets, exercises] = await Promise.all([
      db.sets
        .where('sessionId')
        .anyOf(sessions.map((s) => s.id))
        .toArray(),
      db.exercises.toArray(),
    ])
    return weekRows(days, today, sessions, sets, new Map(exercises.map((e) => [e.id, e])))
  }, [today, offset])
  if (!rows) return null

  function goTo(next: number) {
    const clamped = Math.min(0, next)
    if (clamped === offset) return
    setOpenDay(undefined)
    setParams(clamped === 0 ? {} : { week: String(clamped) }, { replace: true })
  }

  const workouts = rows.filter((d) => d.status === 'done').length
  const title =
    offset === 0
      ? 'This week'
      : offset === -1
        ? 'Last week'
        : formatWeekRange(days[0], days[6], today)
  const here = offset === 0 ? '/' : `/?week=${offset}`

  return (
    <section
      className={styles.poster}
      aria-labelledby={titleId}
      onTouchStart={(e) => {
        const touch = e.touches[0]
        swipe.current =
          e.touches.length === 1 && touch.clientX > EDGE_SWIPE_PX
            ? { x: touch.clientX, y: touch.clientY }
            : undefined
      }}
      onTouchEnd={(e) => {
        const start = swipe.current
        swipe.current = undefined
        if (!start) return
        const dx = e.changedTouches[0].clientX - start.x
        const dy = e.changedTouches[0].clientY - start.y
        // Swiping right reveals the week before, like turning back a page.
        if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) goTo(offset + (dx > 0 ? -1 : 1))
      }}
    >
      <div className={styles.posterHeader}>
        <button
          type="button"
          className={styles.weekArrow}
          aria-label="Previous week"
          onClick={() => goTo(offset - 1)}
        >
          ‹
        </button>
        <h2 id={titleId} className={styles.posterTitle}>
          {title} · {workouts} {workouts === 1 ? 'workout' : 'workouts'}
        </h2>
        <button
          type="button"
          className={styles.weekArrow}
          aria-label="Next week"
          disabled={offset === 0}
          onClick={() => goTo(offset + 1)}
        >
          ›
        </button>
      </div>
      <ol className={styles.split}>
        {rows.map((row) => {
          const open = openDay === row.date
          const cells = (
            <>
              <span className={styles.splitDay}>
                <span className={styles.splitDayName}>
                  {weekdayFormat.format(parseLocalDate(row.date))}
                </span>
                <span className={styles.splitSets}>
                  {row.setCount > 0 ? `${row.setCount} ${row.setCount === 1 ? 'set' : 'sets'}` : ''}
                </span>
              </span>
              <span className={styles.splitLabel}>{row.label}</span>
            </>
          )
          return (
            <li key={row.date}>
              {row.status === 'done' ? (
                <button
                  type="button"
                  className={`${styles.splitRow} ${styles.done}`}
                  aria-expanded={open}
                  aria-controls={`${titleId}-${row.date}`}
                  onClick={() => setOpenDay(open ? undefined : row.date)}
                >
                  {cells}
                </button>
              ) : (
                <div className={`${styles.splitRow} ${styles[row.status]}`}>{cells}</div>
              )}
              {open && (
                <DayOverview id={`${titleId}-${row.date}`} workouts={row.workouts} back={here} />
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function DayOverview({ id, workouts, back }: { id: string; workouts: DayWorkout[]; back: string }) {
  return (
    <div id={id} className={styles.overview}>
      {workouts.map((workout) => (
        <div key={workout.session.id} className={styles.overviewWorkout}>
          {workouts.length > 1 && <h3 className={styles.overviewName}>{workout.name}</h3>}
          <dl className={styles.overviewList}>
            {workout.exercises.map(({ exercise, sets }) => (
              <div key={exercise.id}>
                <dt>{exercise.name}</dt>
                <dd>{sets.map((set) => formatSet(exercise.type, set)).join(' · ')}</dd>
              </div>
            ))}
          </dl>
          <Link
            to={`/history/sessions/${workout.session.id}`}
            state={{ back }}
            className={styles.overviewLink}
          >
            Open workout →
          </Link>
        </div>
      ))}
    </div>
  )
}
