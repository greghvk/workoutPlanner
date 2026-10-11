import { useState } from 'react'
import { Link } from 'react-router'
import styles from './HomePage.module.css'

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** Front page. Quote of the day, week dots and latest PR arrive in milestone 7. */
export function HomePage() {
  const [today] = useState(() => new Date())

  return (
    <div className={styles.page}>
      <p className={styles.date}>{dateFormat.format(today)}</p>

      <figure className={styles.quote} style={{ margin: 0 }}>
        <blockquote className={styles.quoteText} style={{ margin: 0 }}>
          “Practice like you’ve never won, play like you’ve never lost.”
        </blockquote>
        <figcaption className={styles.quoteAuthor}>— Michael Jordan</figcaption>
      </figure>

      <nav aria-label="Main">
        <ul className={styles.actions}>
          <li>
            <Link to="/session/start" className={`${styles.action} ${styles.primary}`}>
              Start workout
            </Link>
          </li>
          <li>
            <Link to="/weight" className={styles.action}>
              Log weight
            </Link>
          </li>
          <li>
            <Link to="/history" className={styles.action}>
              History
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
