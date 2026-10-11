import { Link } from 'react-router'
import styles from './PageHeader.module.css'

type Props = {
  title: string
  backTo?: string
}

export function PageHeader({ title, backTo = '/' }: Props) {
  return (
    <header className={styles.header}>
      <Link to={backTo} className={styles.back}>
        ← Back
      </Link>
      <h1 className={styles.title}>{title}</h1>
    </header>
  )
}
