import { expect, test } from '@playwright/test'

test.use({ serviceWorkers: 'allow' })

test('works offline once loaded, including deep links', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.waitForFunction(async () => {
    await navigator.serviceWorker.ready
    return navigator.serviceWorker.controller !== null
  })

  // Log something while online.
  await page.goto('/weight')
  await page.getByLabel('Weight (kg)', { exact: true }).fill('80')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('button', { name: 'Saved ✓' })).toBeVisible()

  await context.setOffline(true)
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Start workout' })).toBeVisible()
  // Fonts come from the cache too.
  expect(await page.evaluate(() => document.fonts.check('16px Anton'))).toBe(true)

  await page.goto('/history?tab=exercises')
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible()
  await page.goto('/weight')
  await expect(page.getByRole('list', { name: 'Weigh-ins' })).toContainText('80 kg')
})
