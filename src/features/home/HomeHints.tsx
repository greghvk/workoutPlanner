import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../ui/components/Button'
import { InstallHint } from '../../ui/components/InstallHint'
import { isStandalone } from '../../ui/platform'
import styles from './HomePage.module.css'

const DISMISS_KEY = 'hint.install.dismissed'
const BACKUP_EVERY_MS = 30 * 24 * 60 * 60 * 1000
const BACKUP_AFTER_WORKOUTS = 5

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

/** Gentle nudges: install the app when it runs in a browser tab, and back up now and then. */
export function HomeHints({
  workoutCount,
  lastExportAt,
  now,
}: {
  workoutCount: number
  lastExportAt: number | undefined
  now: number
}) {
  const [installDismissed, setInstallDismissed] = useState(readDismissed)
  const showInstall = !installDismissed && !isStandalone()
  const showBackup =
    workoutCount >= BACKUP_AFTER_WORKOUTS &&
    (lastExportAt === undefined || now - lastExportAt > BACKUP_EVERY_MS)

  return (
    <>
      {showBackup && (
        <Link to="/settings" className={styles.hint} aria-label="Back up reminder">
          <strong className={styles.hintTitle}>Back up your gains.</strong>
          <span>
            {lastExportAt === undefined ? 'No backup yet' : 'Last backup over a month ago'}. It
            takes one tap.
          </span>
        </Link>
      )}
      {showInstall && (
        <section className={styles.hint} aria-label="Install the app">
          <strong className={styles.hintTitle}>Put me on your home screen.</strong>
          <InstallHint />
          <Button
            size="small"
            variant="ghost"
            onClick={() => {
              setInstallDismissed(true)
              try {
                localStorage.setItem(DISMISS_KEY, '1')
              } catch {
                // Private mode: it just comes back next visit.
              }
            }}
          >
            Not now
          </Button>
        </section>
      )}
    </>
  )
}
