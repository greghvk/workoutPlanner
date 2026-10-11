import { useState } from 'react'
import { Link } from 'react-router'
import { quotes } from '../../content/quotes'
import { quoteForDate } from '../../domain/quotes'
import styles from './HomePage.module.css'

const weekdayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' })

/** Front page. Week overview and latest PR arrive in milestone 7. */
export function HomePage() {
  const [today] = useState(() => new Date())
  const quote = quoteForDate(today, quotes)

  return (
    <div className={styles.page}>
      <header className={styles.day}>
        <h1 className={styles.weekday}>{weekdayFormat.format(today)}</h1>
        <p className={styles.dayMeta}>
          <span>{dateFormat.format(today)}</span>
          <span className={styles.sets}>10 sets | 7 reps</span>
        </p>
      </header>

      <figure className={styles.quote}>
        <blockquote className={styles.quoteText}>“{quote.text}”</blockquote>
        <figcaption className={styles.quoteAuthor}>
          — {quote.author}
          {quote.source && <span className={styles.quoteSource}>, {quote.source}</span>}
        </figcaption>
        <p className={styles.twist}>{quote.twist}</p>
      </figure>

      <nav aria-label="Main">
        <ul className={styles.actions}>
          <li>
            <Link to="/session/start" className={`${styles.action} ${styles.primary}`}>
              Start workout
              <span aria-hidden="true">→</span>
            </Link>
          </li>
          <li>
            <Link to="/weight" className={styles.action}>
              Log weight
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

      <div className={styles.secondaryLinks}>
        <Link to="/library/exercises">Exercises</Link>
        <Link to="/library/workouts">Workouts</Link>
        <Link to="/settings">Settings</Link>
      </div>
    </div>
  )
}
