import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { lastExportAt } from '../../data/backup'
import { db } from '../../data/db'
import { listPersonalRecords } from '../../data/repos/records'
import { quoteOfTheDay } from '../../data/repos/quotes'
import { getActiveSession } from '../../data/repos/sessions'
import { getWeight } from '../../data/repos/weights'
import { toLocalDate } from '../../domain/dates'
import type { Quote } from '../../domain/quotes'
import { formatElapsed, formatKg, formatRelativeDay, formatSet } from '../../ui/format'
import { useNow } from '../../ui/hooks/useNow'
import styles from './HomePage.module.css'
import { HomeHints } from './HomeHints'
import { WeekPoster } from './WeekPoster'

const weekdayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' })

export function HomePage() {
  // Derived from a ticking clock, so an app left open overnight moves on to the new day.
  const now = useNow()
  const today = new Date(now)
  const todayDate = toLocalDate(today)
  const [quote, setQuote] = useState<Quote>()
  useEffect(() => {
    let current = true
    void quoteOfTheDay(todayDate).then((q) => current && setQuote(q))
    return () => {
      current = false
    }
  }, [todayDate])

  const data = useLiveQuery(async () => {
    const [active, weight, records, lastExport, workoutCount] = await Promise.all([
      getActiveSession(),
      getWeight(todayDate),
      listPersonalRecords(),
      lastExportAt(),
      db.sessions.filter((s) => s.endedAt !== undefined).count(),
    ])
    return {
      active,
      weight,
      latestRecord: records.at(-1),
      lastExport,
      workoutCount,
    }
  }, [todayDate])

  return (
    <div className={styles.page}>
      <header className={styles.day}>
        <h1 className={styles.weekday}>{weekdayFormat.format(today)}</h1>
        <p className={styles.dayMeta}>
          <span>{dateFormat.format(today)}</span>
          <span className={styles.sets}>10 sets | 7 reps</span>
        </p>
      </header>

      {quote && (
        <figure className={styles.quote}>
          <blockquote className={styles.quoteText}>“{quote.text}”</blockquote>
          <figcaption className={styles.quoteAuthor}>
            — {quote.author}
            {quote.source && <span className={styles.quoteSource}>, {quote.source}</span>}
          </figcaption>
          <p className={styles.twist}>{quote.twist}</p>
        </figure>
      )}

      <nav aria-label="Main">
        <ul className={styles.actions}>
          <li>
            {data?.active ? (
              <Link to="/session/active" className={`${styles.action} ${styles.primary}`}>
                <span className={styles.actionText}>
                  Continue workout
                  <small>{formatElapsed(data.active.startedAt, now)} in</small>
                </span>
                <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <Link to="/session/start" className={`${styles.action} ${styles.primary}`}>
                Start workout
                <span aria-hidden="true">→</span>
              </Link>
            )}
          </li>
          <li>
            <Link to="/weight" className={styles.action}>
              <span className={styles.actionText}>
                Log weight
                {data?.weight && <small>{formatKg(data.weight.weightKg)} kg today ✓</small>}
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          </li>
          <li>
            <Link to="/history" className={styles.action}>
              History
              <span aria-hidden="true">→</span>
            </Link>
          </li>
        </ul>
      </nav>

      <WeekPoster today={todayDate} />

      {data?.latestRecord && (
        <Link
          to={`/history/exercises/${data.latestRecord.exercise.id}`}
          className={styles.record}
          aria-label="Latest personal record"
        >
          <span className={styles.recordStamp}>New PR</span>
          <span className={styles.recordText}>
            <strong>
              {data.latestRecord.exercise.name}{' '}
              {formatSet(data.latestRecord.exercise.type, data.latestRecord.set)}
            </strong>
            <span>{formatRelativeDay(data.latestRecord.session.date, todayDate)}</span>
          </span>
        </Link>
      )}

      {data && (
        <HomeHints workoutCount={data.workoutCount} lastExportAt={data.lastExport} now={now} />
      )}

      <div className={styles.secondaryLinks}>
        <Link to="/library/exercises">Exercises</Link>
        <Link to="/library/workouts">Workouts</Link>
        <Link to="/settings">Settings</Link>
      </div>
    </div>
  )
}
