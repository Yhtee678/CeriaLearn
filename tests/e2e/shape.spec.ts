import { expect, test } from '@playwright/test'

test('loads Shape through the normal registry and completes using shared rewards and progress', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start Learning' }).click()
  await page.getByRole('button', { name: /Student 1/ }).click()
  await page.getByRole('button', { name: 'Play Shape Recognition' }).click()
  await page.getByRole('button', { name: 'Skip to Practice' }).click()
  for (let i = 0; i < 5; i++) {
    await page.locator('.option').first().click()
    await expect(page.getByText('Correct! Well done.')).toBeVisible()
    await page.getByRole('button', { name: i < 4 ? 'Next' : 'Finish', exact: true }).click()
  }
  await expect(page.getByText('+20 coins', { exact: true })).toBeVisible()
  await expect(page.getByText('Synced', { exact: true })).toBeVisible()
})
