import { expect, type Page } from '@playwright/test'

type ExerciseTypeLabel = 'Weight × reps' | 'Bodyweight × reps' | 'Time'

export async function createExercise(page: Page, name: string, type: ExerciseTypeLabel) {
  await page.goto('/library/exercises/new')
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Type').selectOption({ label: type })
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await expect(page.getByRole('list', { name: 'Exercises' })).toContainText(name)
}

/** Creates a workout from existing exercises with the default targets (3 × 8–12, or 3 × 60 s). */
export async function createWorkout(page: Page, name: string, exercises: string[]) {
  await page.goto('/library/workouts/new')
  await page.getByLabel('Name', { exact: true }).fill(name)
  for (const exercise of exercises) {
    await page.getByLabel('Add an exercise').selectOption({ label: exercise })
  }
  await page.getByRole('button', { name: 'Create workout' }).click()
  await expect(page.getByRole('list', { name: 'Workouts' })).toContainText(name)
}

/** Sets the stepper labelled `label` inside `scope` to `value`. */
export async function fill(scope: ReturnType<Page['locator']>, label: string, value: string) {
  await scope.getByLabel(label, { exact: true }).fill(value)
}
