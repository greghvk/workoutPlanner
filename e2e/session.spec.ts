import { expect, test, type Page } from '@playwright/test'
import { createExercise, createWorkout, fill, runAsInstalledApp, swipe } from './helpers.ts'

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

async function openLatestWorkout(page: Page) {
  await page.getByRole('link', { name: 'History' }).click()
  await page.getByRole('list', { name: 'Workouts' }).getByRole('link').first().click()
  await expect(page).toHaveURL(/\/history\/sessions\//)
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

  // The next set repeats the one just logged; + and − snap to the next whole kg.
  await expect(bench.getByLabel('Weight (kg)', { exact: true })).toHaveValue('60')
  await bench.getByRole('button', { name: 'Increase weight (kg)' }).click()
  await expect(bench.getByLabel('Weight (kg)', { exact: true })).toHaveValue('61')
  await fill(bench, 'Weight (kg)', '62.5')
  await bench.getByRole('button', { name: 'Increase weight (kg)' }).click()
  await expect(bench.getByLabel('Weight (kg)', { exact: true })).toHaveValue('63')
  await fill(bench, 'Weight (kg)', '62.5')
  await bench.getByRole('button', { name: 'Decrease weight (kg)' }).click()
  await expect(bench.getByLabel('Weight (kg)', { exact: true })).toHaveValue('62')
  await bench.getByRole('button', { name: 'Log set' }).click()
  await bench.getByRole('button', { name: 'Log set' }).click()
  await expect(sets.getByRole('button')).toHaveText(['160 kg × 8', '262 kg × 8', '362 kg × 8'])

  // Edit the second set, delete the third.
  await sets.getByRole('button', { name: /Set 2/ }).click()
  const editor = bench.getByLabel('Edit set')
  await fill(editor, 'Reps', '7')
  await editor.getByRole('button', { name: 'Save' }).click()
  await sets.getByRole('button', { name: /Set 3/ }).click()
  await editor.getByRole('button', { name: 'Delete' }).click()
  await editor.getByRole('button', { name: 'Sure?' }).click()
  await expect(sets.getByRole('button')).toHaveText(['160 kg × 8', '262 kg × 7'])

  const plank = page.getByRole('region', { name: 'Plank' })
  await expect(plank.getByLabel('Seconds', { exact: true })).toHaveValue('60')
  await plank.getByRole('button', { name: 'Log set' }).click()
  await expect(plank.getByRole('list', { name: 'Plank sets' })).toContainText('1:00')

  await page.getByLabel('Notes').fill('Felt strong. Left side especially.')
  await page.getByRole('button', { name: 'Finish workout' }).click()
  // Finishing goes back to the front page; the workout is in history.
  await expect(page).toHaveURL(/\/$/)
  await openLatestWorkout(page)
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
  await expect(page).toHaveURL(/\/$/)

  await startPushDay(page)
  await expect(bench.getByLabel('Previous sessions')).toContainText('80 kg × 6, 70 kg × 10')
  await expect(bench.getByLabel('Weight (kg)', { exact: true })).toHaveValue('80')
  await expect(bench.getByLabel('Reps', { exact: true })).toHaveValue('6')

  await bench.getByRole('button', { name: 'Increase weight (kg)' }).click()
  await bench.getByRole('button', { name: 'Log set' }).click()
  const sets = bench.getByRole('list', { name: 'Bench Press sets' })
  await expect(sets.getByRole('button', { name: /81 kg × 6, personal record/ })).toBeVisible()
  // Later sets repeat the set just logged, not last time's set in that position.
  await expect(bench.getByLabel('Weight (kg)', { exact: true })).toHaveValue('81')
  await expect(bench.getByLabel('Reps', { exact: true })).toHaveValue('6')
  // Matching a record is not a new one.
  await bench.getByRole('button', { name: 'Log set' }).click()
  await expect(sets.getByRole('button')).toHaveText(['181 kg × 6PR', '281 kg × 6'])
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

test('counts up from the last logged set', async ({ page }) => {
  await page.clock.install()
  await setUp(page)
  await startPushDay(page)
  const meta = page.getByText('In progress').locator('..')
  await expect(meta).not.toContainText('Last set')

  const plank = page.getByRole('region', { name: 'Plank' })
  await plank.getByRole('button', { name: 'Log set' }).click()
  await expect(meta).toContainText(/Last set\s*0:0\d/)
  await page.clock.fastForward('01:30')
  await expect(meta).toContainText(/Last set\s*1:3\d/)

  // Logging another set restarts it; it is still there after a reload.
  await plank.getByRole('button', { name: 'Log set' }).click()
  await expect(meta).toContainText(/Last set\s*0:0\d/)
  await page.reload()
  await expect(meta).toContainText(/Last set\s*0:0\d/)
})

test('notes on single sets: add while logging, edit later, see them next time', async ({
  page,
}) => {
  await setUp(page)
  await startPushDay(page)
  const bench = page.getByRole('region', { name: 'Bench Press' })
  const sets = bench.getByRole('list', { name: 'Bench Press sets' })

  await fill(bench, 'Weight (kg)', '60')
  await bench.getByRole('button', { name: '+ Note' }).click()
  await bench.getByLabel('Note', { exact: true }).fill('Paused reps')
  await bench.getByRole('button', { name: 'Log set' }).click()
  await expect(sets.getByRole('button')).toHaveText(['160 kg × 8Paused reps'])
  // The note doesn't carry over: the next set starts without one.
  await expect(bench.getByLabel('Note', { exact: true })).toHaveCount(0)
  await bench.getByRole('button', { name: 'Log set' }).click()
  await expect(sets.getByRole('button')).toHaveText(['160 kg × 8Paused reps', '260 kg × 8'])

  // Add a note to the second set by editing it.
  await sets.getByRole('button', { name: /Set 2/ }).click()
  const editor = bench.getByLabel('Edit set')
  await editor.getByLabel('Note', { exact: true }).fill('Left shoulder twinge')
  await editor.getByRole('button', { name: 'Save' }).click()
  await expect(
    sets.getByRole('button', { name: /Set 2.*Note: Left shoulder twinge/ }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page).toHaveURL(/\/$/)
  await openLatestWorkout(page)
  await expect(sets.getByRole('button', { name: /Set 1.*Note: Paused reps/ })).toBeVisible()

  // Next time, last session's notes are shown with its sets.
  await startPushDay(page)
  await expect(bench.getByLabel('Set notes')).toHaveText([
    'Set 1 Paused repsSet 2 Left shoulder twinge',
  ])

  // And on the exercise's history page.
  await page.goto('/history?tab=exercises')
  await page.getByRole('link', { name: /Bench Press/ }).click()
  await expect(page.getByLabel('Set notes')).toContainText('Left shoulder twinge')
})

test('set inputs are wide enough to show a whole weight', async ({ page }) => {
  await createExercise(page, 'Bench Press', 'Weight × reps')
  await createExercise(page, 'Dips', 'Bodyweight × reps')
  await createWorkout(page, 'Push Day', ['Bench Press', 'Dips'])
  await page.goto('/session/start')
  await page.getByRole('button', { name: /Push Day/ }).click()
  const bench = page.getByRole('region', { name: 'Bench Press' })
  await fill(bench, 'Weight (kg)', '137.25')
  await fill(bench, 'Reps', '100')
  await fill(page.getByRole('region', { name: 'Dips' }), 'Added (kg)', '137.25')

  const clipped = await page
    .locator('input[inputmode]')
    .evaluateAll((inputs) =>
      inputs
        .filter((input) => input.scrollWidth > input.clientWidth)
        .map((input) => (input as HTMLInputElement).value),
    )
  expect(clipped).toEqual([])
})

test('back and finish slide in while scrolling, unless already on screen', async ({ page }) => {
  await setUp(page)
  await startPushDay(page)
  const top = page.getByRole('region', { name: 'Pinned header' })
  const bottom = page.getByRole('region', { name: 'Pinned finish' })
  const scrollBy = (y: number) => page.evaluate((dy) => window.scrollBy(0, dy), y)
  await expect(top).toBeHidden()
  await expect(bottom).toBeHidden()

  await scrollBy(400)
  await expect(bottom).toBeVisible()
  await expect(top).toBeHidden()

  await scrollBy(-100)
  await expect(top.getByRole('link', { name: '← Back' })).toBeVisible()
  await expect(bottom).toBeHidden()

  // At the very bottom the page's own Finish button is on screen, so the bar stays away.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(top).toBeHidden()
  await expect(bottom).toBeHidden()

  // Each step waits for the bars to react: scroll jumps within one frame make a single event.
  await scrollBy(-400)
  await expect(top).toBeVisible()
  await scrollBy(100)
  await expect(bottom).toBeVisible()
  await bottom.getByRole('button', { name: 'Finish' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('the pinned finish bar can discard the workout too', async ({ page }) => {
  await setUp(page)
  await startPushDay(page)
  const bottom = page.getByRole('region', { name: 'Pinned finish' })
  await page.evaluate(() => window.scrollBy(0, 400))
  await bottom.getByRole('button', { name: 'Discard' }).click()
  await bottom.getByRole('button', { name: 'Sure?' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('link', { name: 'Start workout' })).toBeVisible()
})

test('in the installed app, swiping right from the edge goes back', async ({ page }) => {
  await runAsInstalledApp(page)
  await createExercise(page, 'Bench Press', 'Weight × reps')
  await page.getByRole('link', { name: 'Bench Press' }).click()
  await expect(page).toHaveURL(/\/library\/exercises\/.+/)

  // A short drag springs back; starting away from the edge does nothing.
  await swipe(page, 5, 35)
  await swipe(page, 120, 380)
  await page.waitForTimeout(300)
  await expect(page).toHaveURL(/\/library\/exercises\/.+/)

  // Same place as ← Back: the exercise list, then home.
  await swipe(page, 5, 300)
  await expect(page).toHaveURL(/\/library\/exercises$/)
  await swipe(page, 5, 300)
  await expect(page).toHaveURL(/\/$/)
})
