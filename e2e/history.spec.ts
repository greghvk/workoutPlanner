import { expect, test, type Page } from '@playwright/test'
import { createExercise, createWorkout, fill } from './helpers.ts'

async function workoutOn(page: Page, when: string, sets: [string, string][]) {
  await page.clock.setFixedTime(new Date(when))
  await page.goto('/session/start')
  await page.getByRole('button', { name: /Left/ }).click()
  const bench = page.getByRole('region', { name: 'Bench Press' })
  for (const [kg, reps] of sets) {
    await fill(bench, 'Weight (kg)', kg)
    await fill(bench, 'Reps', reps)
    await bench.getByRole('button', { name: 'Log set' }).click()
    await expect(bench.getByRole('list', { name: 'Bench Press sets' })).toContainText(
      `${kg} kg × ${reps}`,
    )
  }
  await page.clock.setFixedTime(new Date(new Date(when).getTime() + 47 * 60_000))
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page).toHaveURL(/\/history\/sessions\//)
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-01T08:00:00'))
  await createExercise(page, 'Bench Press', 'Weight × reps')
  await createWorkout(page, 'Left.', ['Bench Press'])
  await workoutOn(page, '2026-10-05T18:00:00', [
    ['80', '6'],
    ['75', '8'],
  ])
  await workoutOn(page, '2026-10-09T18:00:00', [
    ['82.5', '6'],
    ['75', '8'],
  ])
})

test('lists workouts newest first, with PRs, and edits one', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'History' }).click()
  const list = page.getByRole('list', { name: 'Workouts' })
  await expect(list.getByRole('link')).toHaveText([
    'Left.Fri 9 Oct · 1 exercise · 2 sets · 47 min1 PR',
    /Left.Mon 5 Oct · 1 exercise · 2 sets · 47 min→/,
  ])

  await list.getByRole('link').last().click()
  await expect(page.getByText('Mon 5 Oct')).toBeVisible()
  const bench = page.getByRole('region', { name: 'Bench Press' })
  const sets = bench.getByRole('list', { name: 'Bench Press sets' })
  await sets.getByRole('button', { name: /Set 1/ }).click()
  await fill(bench.getByLabel('Edit set'), 'Weight (kg)', '85')
  await bench.getByLabel('Edit set').getByRole('button', { name: 'Save' }).click()
  await expect(sets.getByRole('button')).toHaveText(['185 kg × 6', '275 kg × 8'])

  await page.getByLabel('Notes').fill('Back-filled from memory')
  await page.getByLabel('Notes').blur()
  await page.getByRole('link', { name: '← Back' }).click()
  // 85 kg on the 5th means the 82.5 kg on the 9th is no longer a record.
  await expect(page.getByRole('list', { name: 'Workouts' })).not.toContainText('PR')
  await page.getByRole('list', { name: 'Workouts' }).getByRole('link').last().click()
  await expect(page.getByLabel('Notes')).toHaveValue('Back-filled from memory')
})

test('shows progress per exercise', async ({ page }) => {
  await page.goto('/history')
  await page.getByRole('button', { name: 'Exercises' }).click()
  await expect(page).toHaveURL(/tab=exercises/)
  await page.getByRole('link', { name: /Bench Press/ }).click()

  const progress = page.getByRole('region', { name: 'Progress' })
  // Epley: 82.5 × (1 + 6/30) = 99
  await expect(progress).toContainText('99 kgBest ever · Estimated 1-rep max')
  await expect(progress.getByRole('img', { name: /Bench Press/ })).toBeVisible()
  await expect(page.getByText('82.5 kg × 6 PR')).toBeVisible()
  await expect(page.getByText('80 kg × 6', { exact: true })).toBeVisible()
})

test('deletes a workout', async ({ page }) => {
  await page.goto('/history')
  await page.getByRole('list', { name: 'Workouts' }).getByRole('link').first().click()
  await page.getByRole('button', { name: 'Delete workout' }).click()
  await page.getByRole('button', { name: 'Tap again to delete for good' }).click()
  await expect(page).toHaveURL(/\/history$/)
  await expect(page.getByRole('list', { name: 'Workouts' }).getByRole('link')).toHaveCount(1)

  await page.getByRole('button', { name: 'Weight' }).click()
  await expect(page).toHaveURL(/\/weight$/)
})
