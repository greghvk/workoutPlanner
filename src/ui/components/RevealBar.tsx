import type { ReactNode } from 'react'
import styles from './RevealBar.module.css'

/**
 * A bar pinned to the top or bottom edge of the screen that slides in when `shown`, so controls
 * at that end of a long page are in reach without scrolling all the way. Hidden bars are also
 * hidden from screen readers and taps.
 */
export function RevealBar({
  edge,
  shown,
  label,
  children,
}: {
  edge: 'top' | 'bottom'
  shown: boolean
  label: string
  children: ReactNode
}) {
  return (
    <section
      aria-label={label}
      className={`${styles.bar} ${styles[edge]}`}
      data-shown={shown || undefined}
    >
      <div className={styles.inner}>{children}</div>
    </section>
  )
}
