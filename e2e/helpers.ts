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

/** A one-finger horizontal swipe at height `y`, as real touch events. */
export async function swipe(page: Page, fromX: number, toX: number, y = 400) {
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x === undefined ? [] : [{ x, y }],
    })
  await touch('touchStart', fromX)
  const steps = 8
  for (let i = 1; i <= steps; i++) await touch('touchMove', fromX + ((toX - fromX) * i) / steps)
  await touch('touchEnd')
  await cdp.detach()
}

/** Makes the page believe it runs as the installed app (from the home screen). */
export async function runAsInstalledApp(page: Page) {
  await page.addInitScript(() => {
    const matchMedia = window.matchMedia.bind(window)
    window.matchMedia = (query) =>
      query === '(display-mode: standalone)'
        ? Object.create(matchMedia(query), { matches: { value: true } })
        : matchMedia(query)
  })
}
