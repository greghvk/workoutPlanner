import { expect, test } from '@playwright/test'

test('create exercises, with validation', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Exercises' }).click()
  await expect(page.getByText('No exercises yet')).toBeVisible()

  await page.getByRole('link', { name: 'New exercise' }).click()
  await page.getByLabel('Name').fill('Bench Press')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await expect(page.getByRole('list', { name: 'Exercises' })).toContainText('Bench Press')

  await page.getByRole('link', { name: 'New exercise' }).click()
  await page.getByLabel('Name').fill('bench press')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await expect(page.getByRole('alert')).toHaveText(
    'You already have an exercise called “Bench Press”',
  )

  await page.getByLabel('Name').fill('Plank')
  await page.getByLabel('Type').selectOption({ label: 'Time' })
  await page.getByRole('button', { name: 'Add exercise' }).click()
  const list = page.getByRole('list', { name: 'Exercises' })
  await expect(list.getByRole('link')).toHaveText([/Bench Press.*Weight × reps/, /Plank.*Time/])
})

test('build a workout, reorder it and edit it later', async ({ page }) => {
  await page.goto('/library/exercises/new')
  await page.getByLabel('Name').fill('Squat')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await expect(page.getByRole('list', { name: 'Exercises' })).toContainText('Squat')

  await page.goto('/library/workouts')
  await page.getByRole('link', { name: 'New workout' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Leg Day')
  await page.getByLabel('Add an exercise').selectOption({ label: 'Squat' })

  await page.getByLabel('Or create a new one').fill('Wall Sit')
  await page.getByLabel('Its type').selectOption({ label: 'Time' })
  await page.getByRole('button', { name: 'Create and add' }).click()

  const exercises = page.getByRole('region', { name: 'Exercises in this workout' })
  await expect(exercises.getByText('Wall Sit')).toBeVisible()
  await exercises.getByRole('button', { name: 'Increase sets' }).first().click() // Squat: 3 → 4
  await page.getByRole('button', { name: 'Move Wall Sit up' }).click()
  await page.getByRole('button', { name: 'Create workout' }).click()

  await expect(page.getByRole('list', { name: 'Workouts' })).toContainText('Leg Day2 exercises')
  await page.getByRole('link', { name: /Leg Day/ }).click()
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Leg Day')
  const names = page.locator('[class*="itemName"]')
  await expect(names).toHaveText(['Wall Sit', 'Squat'])
  // Squat is second now; its sets were bumped to 4.
  await expect(page.getByLabel('Sets', { exact: true }).nth(1)).toHaveValue('4')
  await expect(page.getByLabel('Target sec', { exact: true })).toHaveValue('60')

  await page.getByLabel('Min reps', { exact: true }).fill('12')
  await page.getByLabel('Max reps', { exact: true }).fill('6')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('alert')).toHaveText('Rep range for Squat goes from high to low')
})

test('delete unused exercises, archive used ones and restore them', async ({ page }) => {
  await page.goto('/library/exercises/new')
  await page.getByLabel('Name').fill('Curl')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await page.getByRole('link', { name: 'New exercise' }).click()
  await page.getByLabel('Name').fill('Dips')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await expect(page.getByRole('list', { name: 'Exercises' })).toContainText('Dips')

  await page.goto('/library/workouts/new')
  await page.getByLabel('Name', { exact: true }).fill('Arms')
  await page.getByLabel('Add an exercise').selectOption({ label: 'Dips' })
  await page.getByRole('button', { name: 'Create workout' }).click()
  await expect(page.getByRole('list', { name: 'Workouts' })).toContainText('Arms')

  await page.goto('/library/exercises')
  await page.getByRole('link', { name: /Curl/ }).click()
  await page.getByRole('button', { name: 'Delete exercise' }).click()
  await page.getByRole('button', { name: 'Tap again to delete' }).click()
  await expect(page.getByRole('list', { name: 'Exercises' })).not.toContainText('Curl')

  // Dips is in a workout, so it is archived rather than deleted.
  await page.getByRole('link', { name: /Dips/ }).click()
  await page.getByRole('button', { name: 'Delete exercise' }).click()
  await page.getByRole('button', { name: 'Tap again to delete' }).click()
  await expect(page.getByText('No exercises yet')).toBeVisible()
  await expect(page.getByText('Archived')).toBeVisible()
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByRole('list', { name: 'Exercises' })).toContainText('Dips')
})
