import { readFile } from 'node:fs/promises'
import { devices, expect, test, type Page } from '@playwright/test'
import { createExercise } from './helpers.ts'

// Force the download path: the share sheet can't be driven from a test.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: undefined })
  })
})

async function exportBackup(page: Page): Promise<string> {
  await page.goto('/settings')
  await expect(page.getByText('No backup yet.')).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^planner-backup-\d{4}-\d{2}-\d{2}\.json$/)
  await expect(page.getByRole('button', { name: 'Backup saved ✓' })).toBeVisible()
  await expect(page.getByText('Last backup: today.')).toBeVisible()
  return (await file.path())!
}

test('back up on one device and restore on another', async ({ page, browser, baseURL }) => {
  await createExercise(page, 'Bench Press', 'Weight × reps')
  await page.goto('/weight')
  await page.getByLabel('Weight (kg)', { exact: true }).fill('81.7')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('button', { name: 'Saved ✓' })).toBeVisible()
  const backupPath = await exportBackup(page)
  const backup = JSON.parse(await readFile(backupPath, 'utf8'))
  expect(backup).toMatchObject({ format: 'workout-planner-backup', version: 1 })

  // A fresh browser profile stands in for a new phone.
  const fresh = await browser.newContext({ ...devices['iPhone 13'], baseURL })
  const other = await fresh.newPage()
  await other.goto('/library/exercises')
  await expect(other.getByText('No exercises yet')).toBeVisible()
  await other.goto('/settings')
  await other.getByLabel('Backup file').setInputFiles(backupPath)
  const restore = other.getByRole('region', { name: 'Restore' })
  await expect(restore.getByRole('listitem')).toHaveText([
    '1 exercise',
    '0 workout plans',
    '0 logged workouts (0 sets)',
    '1 weigh-in',
  ])
  await restore.getByRole('button', { name: 'Replace my data with this backup' }).click()
  await restore.getByRole('button', { name: 'Tap again: this deletes what’s here now' }).click()
  await expect(restore.getByText('Restored. Welcome back.')).toBeVisible()

  await other.goto('/library/exercises')
  await expect(other.getByRole('list', { name: 'Exercises' })).toContainText('Bench Press')
  await other.goto('/weight')
  await expect(other.getByRole('list', { name: 'Weigh-ins' })).toContainText('81.7 kg')
  await fresh.close()
})

test('a damaged backup is refused and nothing changes', async ({ page }) => {
  await createExercise(page, 'Squat', 'Weight × reps')
  await page.goto('/settings')
  await page.getByLabel('Backup file').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"format":"workout-planner-backup","version":1,"exercises":[{"id":1}]}'),
  })
  await expect(page.getByRole('alert')).toHaveText('The backup has a damaged exercise (number 1).')
  await expect(page.getByRole('button', { name: /Replace my data/ })).toHaveCount(0)
  await page.goto('/library/exercises')
  await expect(page.getByRole('list', { name: 'Exercises' })).toContainText('Squat')
})

test('reminds you to back up once there are five workouts', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back up reminder' })).toHaveCount(0)
  // Seed five finished workouts directly.
  await page.evaluate(async () => {
    const open = indexedDB.open('planner')
    const db: IDBDatabase = await new Promise(
      (resolve) => (open.onsuccess = () => resolve(open.result)),
    )
    const tx = db.transaction('sessions', 'readwrite')
    for (let i = 1; i <= 5; i++) {
      tx.objectStore('sessions').put({
        id: `s${i}`,
        exerciseIds: [],
        startedAt: i,
        endedAt: i + 1,
        date: `2026-01-0${i}`,
        updatedAt: i,
      })
    }
    await new Promise((resolve) => (tx.oncomplete = resolve))
    db.close()
  })
  await page.reload()
  await page.getByRole('link', { name: 'Back up reminder' }).click()
  await expect(page).toHaveURL(/\/settings$/)
  await exportBackup(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back up reminder' })).toHaveCount(0)
})

test('the install hint can be dismissed for good', async ({ page }) => {
  await page.goto('/')
  const hint = page.getByRole('region', { name: 'Install the app' })
  await expect(hint).toContainText('Add to Home Screen')
  await hint.getByRole('button', { name: 'Not now' }).click()
  await expect(hint).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(hint).toHaveCount(0)
})
