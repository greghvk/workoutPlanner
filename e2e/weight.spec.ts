import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-11T09:00:00'))
})

async function log(page: Page, date: string, kg: string) {
  const form = page.getByRole('form', { name: 'Log weight' })
  await form.getByLabel('Date').fill(date)
  await form.getByLabel('Weight (kg)', { exact: true }).fill(kg)
  await form.getByRole('button', { name: /^(Save|Update)$/ }).click()
  await expect(form.getByRole('button', { name: 'Saved ✓' })).toBeVisible()
}

test('log today, then correct it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Log weight' }).click()
  await expect(page.getByText('Log your first weigh-in')).toBeVisible()
  const form = page.getByRole('form', { name: 'Log weight' })
  await expect(form.getByLabel('Date')).toHaveValue('2026-10-11')

  await form.getByLabel('Weight (kg)', { exact: true }).fill('82,4')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('list', { name: 'Weigh-ins' })).toContainText('82.4 kg')

  await form.getByRole('button', { name: 'Decrease weight (kg)' }).click()
  await form.getByRole('button', { name: 'Decrease weight (kg)' }).click()
  await form.getByRole('button', { name: 'Update' }).click()
  await expect(page.getByRole('list', { name: 'Weigh-ins' }).getByRole('button')).toHaveText([
    /82.2 kg/,
  ])
})

test('daily values vs the 7-day average, ranges, and the choice is remembered', async ({
  page,
}) => {
  await page.goto('/weight')
  await log(page, '2026-07-01', '90')
  await log(page, '2026-10-01', '84')
  await log(page, '2026-10-05', '83')
  await log(page, '2026-10-11', '82')

  const chart = page.getByRole('region', { name: 'Weight chart' })
  await chart.getByRole('button', { name: '1M' }).click()
  await expect(chart.getByRole('figure')).toContainText('82 kgSun 11 Oct')
  await expect(chart).toContainText('−2 kgChange in range')

  await chart.getByRole('button', { name: '7-day avg' }).click()
  // 5–11 Oct averages 83 and 82.
  await expect(chart.getByRole('figure')).toContainText('82.5 kg')
  await expect(chart).toContainText('−1.5 kgAverage change in range')

  await chart.getByRole('button', { name: 'All' }).click()
  await expect(chart).toContainText('−7.5 kgAverage change in range')

  await page.reload()
  await expect(chart.getByRole('button', { name: '7-day avg' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(chart.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
})

test('rejects future dates; edits and deletes past entries from the list', async ({ page }) => {
  await page.goto('/weight')
  const form = page.getByRole('form', { name: 'Log weight' })
  await form.getByLabel('Date').fill('2026-10-12')
  await form.getByLabel('Weight (kg)', { exact: true }).fill('80')
  await form.getByRole('button', { name: 'Save' }).click()
  // The date field's max blocks it before it reaches the app's own check.
  expect(await form.getByLabel('Date').evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(
    false,
  )
  await expect(page.getByText('Log your first weigh-in')).toBeVisible()

  await log(page, '2026-10-09', '83.5')
  await log(page, '2026-10-11', '82.9')
  const list = page.getByRole('list', { name: 'Weigh-ins' })
  await expect(list.getByRole('button')).toHaveText([/Sun 11 Oct82.9 kg−0.6/, /Fri 9 Oct83.5 kg/])

  await list.getByRole('button', { name: /9 Oct/ }).click()
  await expect(form.getByLabel('Date')).toHaveValue('2026-10-09')
  await expect(form.getByLabel('Weight (kg)', { exact: true })).toHaveValue('83.5')
  await form.getByRole('button', { name: 'Delete Fri 9 Oct entry' }).click()
  await form.getByRole('button', { name: 'Tap again to delete' }).click()
  await expect(list.getByRole('button')).toHaveText([/Sun 11 Oct82.9 kg/])
})
