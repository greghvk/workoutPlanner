import { expect, test } from '@playwright/test'
import { createExercise, createWorkout, fill, swipe } from './helpers.ts'

test('quote of the day changes with the day', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-11T09:00:00'))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sunday')
  const sunday = await page.getByRole('blockquote').textContent()

  await page.clock.setFixedTime(new Date('2026-10-12T09:00:00'))
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Monday')
  await expect(page.getByRole('blockquote')).not.toHaveText(sunday!)
})

test('a fresh start: this week is empty and there is no PR yet', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-08T09:00:00')) // Thursday
  await page.goto('/')
  const week = page.getByRole('region', { name: 'This week' })
  await expect(week.getByRole('heading')).toHaveText('This week · 0 workouts')
  await expect(week.getByRole('listitem')).toHaveText([
    'MondayRest.',
    'TuesdayRest.',
    'WednesdayRest.',
    'ThursdayToday.',
    'Friday',
    'Saturday',
    'Sunday',
  ])
  await expect(page.getByRole('link', { name: 'Latest personal record' })).toHaveCount(0)
})

test('shows the week, today’s weight, the latest PR and a workout to continue', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-10-05T08:00:00'))
  await createExercise(page, 'Bench Press', 'Weight × reps')
  await createWorkout(page, 'Left.', ['Bench Press'])

  for (const [when, kg] of [
    ['2026-10-05T18:00:00', '80'],
    ['2026-10-07T18:00:00', '85'],
  ]) {
    await page.clock.setFixedTime(new Date(when))
    await page.goto('/session/start')
    await page.getByRole('button', { name: /Left/ }).click()
    const bench = page.getByRole('region', { name: 'Bench Press' })
    await fill(bench, 'Weight (kg)', kg)
    await bench.getByRole('button', { name: 'Log set' }).click()
    await bench.getByRole('button', { name: 'Log set' }).click()
    await expect(
      bench.getByRole('list', { name: 'Bench Press sets' }).getByRole('listitem'),
    ).toHaveCount(2)
    await page.getByRole('button', { name: 'Finish workout' }).click()
    await expect(page).toHaveURL(/\/$/)
  }

  await page.clock.setFixedTime(new Date('2026-10-08T07:30:00'))
  await page.goto('/weight')
  await page.getByLabel('Weight (kg)', { exact: true }).fill('82.4')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('button', { name: 'Saved ✓' })).toBeVisible()

  await page.goto('/')
  const week = page.getByRole('region', { name: 'This week' })
  await expect(week.getByRole('heading')).toHaveText('This week · 2 workouts')
  await expect(week.getByRole('listitem')).toHaveText([
    'Monday2 setsLeft.',
    'TuesdayRest.',
    'Wednesday2 setsLeft.',
    'ThursdayToday.',
    'Friday',
    'Saturday',
    'Sunday',
  ])
  await expect(page.getByRole('link', { name: /Log weight/ })).toContainText('82.4 kg today ✓')
  const record = page.getByRole('link', { name: 'Latest personal record' })
  await expect(record).toContainText('New PRBench Press 85 kg × 8yesterday')
  await record.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Bench Press' })).toBeVisible()

  await page.goto('/session/start')
  await page.getByRole('button', { name: /Left/ }).click()
  await expect(page).toHaveURL(/\/session\/active$/)
  await page.clock.setFixedTime(new Date('2026-10-08T08:05:00'))
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Continue workout/ })).toContainText('35 min in')
  await page.getByRole('link', { name: /Continue workout/ }).click()
  await expect(page).toHaveURL(/\/session\/active$/)
})

test('browse earlier weeks and unfold what was done on a day', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-01T08:00:00'))
  await createExercise(page, 'Bench Press', 'Weight × reps')
  await createExercise(page, 'Plank', 'Time')
  await createWorkout(page, 'Left.', ['Bench Press', 'Plank'])
  await page.clock.setFixedTime(new Date('2026-10-01T18:00:00')) // Thursday the week before
  await page.goto('/session/start')
  await page.getByRole('button', { name: /Left/ }).click()
  const bench = page.getByRole('region', { name: 'Bench Press' })
  await fill(bench, 'Weight (kg)', '80')
  await fill(bench, 'Reps', '6')
  await bench.getByRole('button', { name: 'Log set' }).click()
  await bench.getByRole('button', { name: 'Log set' }).click()
  await page.getByRole('region', { name: 'Plank' }).getByRole('button', { name: 'Log set' }).click()
  await expect(page.getByRole('list', { name: 'Plank sets' })).toContainText('1:00')
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page).toHaveURL(/\/$/)

  await page.clock.setFixedTime(new Date('2026-10-08T09:00:00'))
  await page.goto('/')
  const week = page
    .getByRole('region')
    .filter({ has: page.getByRole('button', { name: 'Previous week' }) })
  await expect(week.getByRole('heading')).toHaveText('This week · 0 workouts')
  await expect(week.getByRole('button', { name: 'Next week' })).toBeDisabled()

  await week.getByRole('button', { name: 'Previous week' }).click()
  await expect(week.getByRole('heading')).toHaveText('Last week · 1 workout')
  const thursday = week.getByRole('button', { name: /Thursday/ })
  await expect(thursday).toHaveAttribute('aria-expanded', 'false')
  await thursday.click()
  await expect(thursday).toHaveAttribute('aria-expanded', 'true')
  const overview = week.getByRole('definition')
  await expect(week.getByRole('term')).toHaveText(['Bench Press', 'Plank'])
  await expect(overview).toHaveText(['80 kg × 6 · 80 kg × 6', '1:00'])

  // The workout opens in full, and Back returns to the same week.
  await week.getByRole('link', { name: 'Open workout' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Left.' })).toBeVisible()
  await page.getByRole('link', { name: '← Back' }).click()
  await expect(week.getByRole('heading')).toHaveText('Last week · 1 workout')

  await week.getByRole('button', { name: 'Previous week' }).click()
  await expect(week.getByRole('heading')).toHaveText('21–27 Sept · 0 workouts')

  // Swiping the poster moves between weeks too: right for earlier, left for later.
  await expect(page.getByRole('blockquote')).toBeVisible() // the quote above it has settled
  await week.getByRole('list').scrollIntoViewIfNeeded()
  const box = (await week.getByRole('list').boundingBox())!
  const y = box.y + box.height / 2
  await swipe(page, 100, 300, y)
  await expect(week.getByRole('heading')).toHaveText('14–20 Sept · 0 workouts')
  await swipe(page, 300, 100, y)
  await expect(week.getByRole('heading')).toHaveText('21–27 Sept · 0 workouts')
  await swipe(page, 300, 100, y)
  await expect(week.getByRole('heading')).toHaveText('Last week · 1 workout')
  await swipe(page, 300, 100, y)
  await expect(week.getByRole('heading')).toHaveText('This week · 0 workouts')
  await swipe(page, 300, 100, y)
  await expect(week.getByRole('heading')).toHaveText('This week · 0 workouts')
})
