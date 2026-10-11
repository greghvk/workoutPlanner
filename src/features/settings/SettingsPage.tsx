import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import {
  createBackup,
  lastExportAt,
  parseBackup,
  recordExport,
  restoreBackup,
  summarize,
  type Backup,
} from '../../data/backup'
import { toLocalDate } from '../../domain/dates'
import { Button, ConfirmButton } from '../../ui/components/Button'
import { ErrorText } from '../../ui/components/Field'
import { InstallHint } from '../../ui/components/InstallHint'
import { PageHeader } from '../../ui/components/PageHeader'
import { Stack } from '../../ui/components/Stack'
import { formatRelativeDay } from '../../ui/format'
import { useAction } from '../../ui/hooks/useAction'
import { isStandalone, requestPersistentStorage, saveFile, storageStatus } from '../../ui/platform'
import styles from './SettingsPage.module.css'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <Stack>
        <BackupCard />
        <RestoreCard />
        <StorageCard />
        {!isStandalone() && (
          <section className={styles.card} aria-label="Install">
            <h2>Install the app</h2>
            <InstallHint />
          </section>
        )}
        <p className={styles.muted}>
          Everything you log stays on this device. Nothing is sent anywhere.
        </p>
      </Stack>
    </>
  )
}

function BackupCard() {
  const last = useLiveQuery(async () => ({ at: await lastExportAt() }), [])
  const { run, error, pending } = useAction()
  const [done, setDone] = useState(false)

  async function exportNow() {
    setDone(false)
    const ok = await run(async () => {
      const backup = await createBackup()
      const file = new File(
        [JSON.stringify(backup, null, 1)],
        `planner-backup-${toLocalDate(new Date(backup.exportedAt))}.json`,
        { type: 'application/json' },
      )
      try {
        await saveFile(file)
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return false
        throw e
      }
      await recordExport(backup.exportedAt)
      return true
    })
    if (ok) setDone(true)
  }

  return (
    <section className={styles.card} aria-label="Back up">
      <h2>Back up</h2>
      <p>
        Saves all your exercises, workouts and weigh-ins to a file. Keep it in Files, iCloud or
        email it to yourself.
      </p>
      {last && (
        <p className={styles.muted}>
          {last.at
            ? `Last backup: ${formatRelativeDay(toLocalDate(new Date(last.at)))}.`
            : 'No backup yet.'}
        </p>
      )}
      <ErrorText>{error}</ErrorText>
      <Button variant="primary" block disabled={pending} onClick={exportNow}>
        {done ? 'Backup saved ✓' : 'Export backup'}
      </Button>
    </section>
  )
}

function RestoreCard() {
  const input = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<Backup>()
  const [restored, setRestored] = useState(false)
  const { run, error, setError, pending } = useAction()
  const summary = backup && summarize(backup)

  async function pick(file: File | undefined) {
    setBackup(undefined)
    setRestored(false)
    if (!file) return
    const parsed = await run(async () => parseBackup(await file.text()))
    if (parsed) setBackup(parsed)
  }

  async function restore() {
    if (!backup) return
    const ok = await run(async () => (await restoreBackup(backup), true))
    if (ok) {
      setBackup(undefined)
      setRestored(true)
    }
  }

  return (
    <section className={styles.card} aria-label="Restore">
      <h2>Restore</h2>
      <p>Replaces everything on this device with a backup file.</p>
      <input
        ref={input}
        className={styles.fileInput}
        type="file"
        accept="application/json,.json"
        aria-label="Backup file"
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <Button block disabled={pending} onClick={() => input.current?.click()}>
        Choose backup file
      </Button>
      <ErrorText>{error}</ErrorText>
      {summary && (
        <>
          <p>Backup from {formatRelativeDay(toLocalDate(new Date(summary.exportedAt)))} with:</p>
          <ul className={styles.summary}>
            <li>{plural(summary.exercises, 'exercise')}</li>
            <li>{plural(summary.workouts, 'workout plan')}</li>
            <li>
              {plural(summary.sessions, 'logged workout')} ({plural(summary.sets, 'set')})
            </li>
            <li>{plural(summary.weights, 'weigh-in')}</li>
          </ul>
          <ConfirmButton
            block
            onConfirm={restore}
            confirmLabel="Tap again: this deletes what’s here now"
          >
            Replace my data with this backup
          </ConfirmButton>
          <Button
            variant="ghost"
            block
            onClick={() => {
              setBackup(undefined)
              setError(undefined)
            }}
          >
            Cancel
          </Button>
        </>
      )}
      {restored && <p className={styles.good}>Restored. Welcome back.</p>}
    </section>
  )
}

function StorageCard() {
  const [status, setStatus] = useState<{ persisted: boolean; usedBytes?: number }>()
  useEffect(() => {
    let cancelled = false
    void storageStatus().then((s) => !cancelled && setStatus(s))
    return () => {
      cancelled = true
    }
  }, [])
  if (!status) return null

  return (
    <section className={styles.card} aria-label="Storage">
      <h2>Storage</h2>
      {status.persisted ? (
        <p className={styles.good}>
          Protected: the browser won’t clear your data to free up space.
        </p>
      ) : (
        <>
          <p className={styles.warn}>
            Not protected yet: the browser may clear data it hasn’t seen in a while.
          </p>
          <p className={styles.muted}>
            Installing the app to your home screen usually fixes this. Regular backups are the sure
            way.
          </p>
          <Button
            block
            onClick={async () =>
              setStatus({ ...status, persisted: await requestPersistentStorage() })
            }
          >
            Ask to protect my data
          </Button>
        </>
      )}
      {status.usedBytes !== undefined && (
        <p className={styles.muted}>Using {Math.max(1, Math.round(status.usedBytes / 1024))} KB.</p>
      )}
    </section>
  )
}
