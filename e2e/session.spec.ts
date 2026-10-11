import { expect, test, type Page } from '@playwright/test'
import { createExercise, createWorkout, fill } from './helpers.ts'

async function setUp(page: Page) {
  await createExercise(page, 'Bench Press', 'Weight × reps')
  await createExercise(page, 'Plank', 'Time')
  await createWorkout(page, 'Push Day', ['Bench Press', 'Plank'])
}

async function startPushDay(page: Page) {
  await page.goto('/')
  await page.getByRole('link', { name: 'Start workout' }).click()
  await page.getByRole('button', { name: /Push Day/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Push Day' })).toBeVisible()
}

test('log, edit and delete sets, then finish', async ({ page }) => {
  await setUp(page)
  await startPushDay(page)

  const bench = page.getByRole('region', { name: 'Bench Press' })
  await expect(bench.getByText('3 sets | 8–12 reps')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Plank' }).getByText('3 sets | 1:00')).toBeVisible()

  // Reps are prefilled from the target; weight is blank, so logging fails until it is entered.
  await expect(bench.getByLabel('Reps', { exact: true })).toHaveValue('8')
  await bench.getByRole('button', { name: 'Log set' }).click()
  await expect(bench.getByRole('alert')).toHaveText('Enter both weight and reps')

  await fill(bench, 'Weight (kg)', '60')
  await bench.getByRole('button', { name: 'Log set' }).click()
  const sets = bench.getByRole('list', { name: 'Bench Press sets' })
  await expect(sets.getByRole('button')).toHaveText(['160 kg × 8'])

  // The next set repeats the one just logged; the + button adds 2.5 kg.
  await expect(bench.getByLabel('Weight (kg)', { exact: true })).toHaveValue('60')
  await bench.getByRole('button', { name: 'Increase weight (kg)' }).click()
  await bench.getByRole('button', { name: 'Log set' }).click()
  await bench.getByRole('button', { name: 'Log set' }).click()
  await expect(sets.getByRole('button')).toHaveText(['160 kg × 8', '262.5 kg × 8', '362.5 kg × 8'])

  // Edit the second set, delete the third.
  await sets.getByRole('button', { name: /Set 2/ }).click()
  const editor = bench.getByLabel('Edit set')
  await fill(editor, 'Reps', '7')
  await editor.getByRole('button', { name: 'Save' }).click()
  await sets.getByRole('button', { name: /Set 3/ }).click()
  await editor.getByRole('button', { name: 'Delete' }).click()
  await editor.getByRole('button', { name: 'Sure?' }).click()
  await expect(sets.getByRole('button')).toHaveText(['160 kg × 8', '262.5 kg × 7'])

  const plank = page.getByRole('region', { name: 'Plank' })
  await expect(plank.getByLabel('Seconds', { exact: true })).toHaveValue('60')
  await plank.getByRole('button', { name: 'Log set' }).click()
  await expect(plank.getByRole('list', { name: 'Plank sets' })).toContainText('1:00')

  await page.getByLabel('Notes').fill('Felt strong. Left side especially.')
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page).toHaveURL(/\/history\/sessions\//)
  await expect(page.getByRole('heading', { level: 1, name: 'Push Day' })).toBeVisible()
  await expect(page.getByLabel('Notes')).toHaveValue('Felt strong. Left side especially.')
})

test('shows last time, prefills from it and flags personal records', async ({ page }) => {
  await setUp(page)
  await startPushDay(page)
  const bench = page.getByRole('region', { name: 'Bench Press' })
  await fill(bench, 'Weight (kg)', '80')
  await fill(bench, 'Reps', '6')
  await bench.getByRole('button', { name: 'Log set' }).click()
  await fill(bench, 'Weight (kg)', '70')
  await fill(bench, 'Reps', '10')
  await bench.getByRole('button', { name: 'Log set' }).click()
  // Nothing is a PR in an exercise's first session.
  await expect(bench.getByText('PR', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page).toHaveURL(/\/history\/sessions\//)

  await startPushDay(page)
  await expect(bench.getByLabel('Previous sessions')).toContainText('80 kg × 6, 70 kg × 10')
  await expect(bench.getByLabel('Weight (kg)', { exact: true })).toHaveValue('80')
  await expect(bench.getByLabel('Reps', { exact: true })).toHaveValue('6')

  await bench.getByRole('button', { name: 'Increase weight (kg)' }).click()
  await bench.getByRole('button', { name: 'Log set' }).click()
  const sets = bench.getByRole('list', { name: 'Bench Press sets' })
  await expect(sets.getByRole('button', { name: /82.5 kg × 6, personal record/ })).toBeVisible()
  // Second position prefills from last time's second set; repeating it is not a PR.
  await expect(bench.getByLabel('Weight (kg)', { exact: true })).toHaveValue('70')
  await bench.getByRole('button', { name: 'Log set' }).click()
  await expect(sets.getByText('PR', { exact: true })).toHaveCount(1)
})

test('a workout in progress survives a reload and is resumed from the start page', async ({
  page,
}) => {
  await setUp(page)
  await startPushDay(page)
  const bench = page.getByRole('region', { name: 'Bench Press' })
  await fill(bench, 'Weight (kg)', '50')
  await bench.getByRole('button', { name: 'Log set' }).click()
  await expect(bench.getByRole('list', { name: 'Bench Press sets' })).toContainText('50 kg × 8')

  await page.reload()
  await expect(bench.getByRole('list', { name: 'Bench Press sets' })).toContainText('50 kg × 8')

  await page.goto('/')
  await page.getByRole('link', { name: /Continue workout/ }).click()
  await expect(page).toHaveURL(/\/session\/active$/)
  await expect(bench.getByRole('list', { name: 'Bench Press sets' })).toContainText('50 kg × 8')

  // Going to the start page also leads back to the workout in progress.
  await page.goto('/session/start')
  await expect(page).toHaveURL(/\/session\/active$/)
  await expect(bench.getByRole('list', { name: 'Bench Press sets' })).toContainText('50 kg × 8')
})

test('an empty workout: add, reorder and remove exercises, then discard', async ({ page }) => {
  await createExercise(page, 'Pull-ups', 'Bodyweight × reps')
  await page.goto('/session/start')
  await expect(page.getByText('No workouts yet')).toBeVisible()
  await page.getByRole('button', { name: 'Empty workout' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Workout' })).toBeVisible()

  await page.getByLabel('Add an exercise').selectOption({ label: 'Pull-ups' })
  await page.getByLabel('Create an exercise').fill('Dips')
  await page.getByLabel('Its type').selectOption({ label: 'Bodyweight × reps' })
  await page.getByRole('button', { name: 'Create and add' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Pull-ups', 'Dips'])

  await page.getByRole('button', { name: 'Move Dips up' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Dips', 'Pull-ups'])

  const pullUps = page.getByRole('region', { name: 'Pull-ups' })
  await fill(pullUps, 'Reps', '10')
  await pullUps.getByRole('button', { name: 'Log set' }).click()
  await fill(pullUps, 'Added (kg)', '10')
  await fill(pullUps, 'Reps', '5')
  await pullUps.getByRole('button', { name: 'Log set' }).click()
  await expect(pullUps.getByRole('list', { name: 'Pull-ups sets' }).getByRole('button')).toHaveText(
    ['110 reps', '2+10 kg × 5'],
  )

  await page.getByRole('button', { name: 'Remove Dips' }).click()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Pull-ups'])

  await page.getByRole('button', { name: 'Discard workout' }).click()
  await page.getByRole('button', { name: 'Tap again to throw it away' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/session/active')
  await expect(page.getByText('No workout in progress.')).toBeVisible()
})

test('finishing with nothing logged discards the workout', async ({ page }) => {
  await page.goto('/session/start')
  await page.getByRole('button', { name: 'Empty workout' }).click()
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/session/active')
  await expect(page.getByText('No workout in progress.')).toBeVisible()
})
