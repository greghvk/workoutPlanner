import { Link } from 'react-router'
import styles from './PageHeader.module.css'

type Props = {
  title: string
  backTo?: string
}

export function PageHeader({ title, backTo = '/' }: Props) {
  return (
    <header className={styles.header}>
      <Link to={backTo} className={styles.back} data-back-link>
        ← Back
      </Link>
      <h1 className={styles.title}>
        {title}
        {/* The poster's full stop, unless the title already ends in punctuation. */}
        {!/[.!?]$/.test(title) && (
          <span className={styles.stop} aria-hidden="true">
            .
          </span>
        )}
      </h1>
    </header>
  )
}
