import type { ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './List.module.css'

export function List({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul className={styles.list} aria-label={label}>
      {children}
    </ul>
  )
}

export function ListLink({
  to,
  title,
  meta,
  trailing,
}: {
  to: string
  title: ReactNode
  meta?: ReactNode
  trailing?: ReactNode
}) {
  return (
    <li>
      <Link to={to} className={styles.row}>
        <span className={styles.main}>
          <span className={styles.title}>{title}</span>
          {meta && <span className={styles.meta}>{meta}</span>}
        </span>
        {trailing ?? (
          <span className={styles.chevron} aria-hidden="true">
            →
          </span>
        )}
      </Link>
    </li>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className={styles.empty}>{children}</div>
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className={styles.sectionTitle}>{children}</h2>
}
