import { expect, test, type Page } from '@playwright/test'

async function begin(page: Page, name: string, student: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start Learning' }).click()
  await page.getByRole('button', { name: new RegExp(student) }).click()
  await page.getByRole('button', { name: 'Play ' + name }).click()
  await expect(page.getByText(/Card 1 of/)).toBeVisible()
}

async function finish(page: Page, completed = true) {
  await page.getByRole('button', { name: 'Skip to Practice' }).click()
  for (let i = 0; i < 5; i++) {
    await expect(page.getByText('Question ' + (i + 1) + ' of 5')).toBeVisible()
    for (const choice of await page.locator('button.option').all()) {
      await choice.click()
      if (await page.getByText('✓ Well done!').isVisible()) break
    }
    await page.getByRole('button', { name: i === 4 ? 'Finish' : 'Next', exact: true }).click()
  }
  if (completed) await expect(page.getByRole('heading', { name: 'Activity Complete' })).toBeVisible()
}

test('completes all activities, persists an offline result, and reports synchronized progress', async ({ page, context }) => {
  for (const [i, activity] of ['Colour Recognition', 'Number Recognition', 'Picture Matching'].entries()) {
    await begin(page, activity, 'Student ' + (i + 1))
    if (i === 1) {
      await page.getByRole('button', { name: 'Count block 1', exact: true }).click()
      await expect(page.locator('.live-counter').getByText('One', { exact: true })).toBeVisible()
      await context.setOffline(true)
    }
    await finish(page)
    if (i === 1) {
      await expect(page.getByText('Saved on this device · Waiting to sync')).toBeVisible()
      await context.setOffline(false)
    }
    await expect(page.getByText('Synced', { exact: true })).toBeVisible()
  }

  await page.getByRole('button', { name: 'CeriaLearn Home', exact: true }).click()
  await page.getByRole('button', { name: 'Teacher Portal' }).click()
  await page.getByLabel('Teacher PIN').fill('183726')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByRole('button', { name: 'Reports', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Reports' }).click()
  await page.getByRole('combobox', { name: 'Student', exact: true }).selectOption('ST002')
  await expect(page.getByRole('cell', { name: 'Number Recognition' })).toBeVisible()
  await page.getByRole('button', { name: 'Lock Portal' }).click()
  await expect(page.getByLabel('Teacher PIN')).toBeVisible()
  await expect(page.getByRole('cell', { name: 'Number Recognition' })).toHaveCount(0)
})

test('recovers an IndexedDB save failure and a lost server acknowledgement without duplicate coins', async ({ page, context }) => {
  let submissions = 0
  await context.addInitScript(() => {
    const add = IDBObjectStore.prototype.add
    let failed = false
    IDBObjectStore.prototype.add = function(value: unknown, key?: IDBValidKey) {
      if (!failed && this.name === 'progressRecords') {
        failed = true
        this.transaction.abort()
        throw new DOMException('Test storage fault', 'AbortError')
      }
      return add.call(this, value, key)
    }
  })
  await page.route('**/api/progress', async route => {
    if (route.request().method() !== 'POST' || ++submissions !== 1) return route.continue()
    const response = await route.fetch()
    expect(response.status()).toBe(201)
    await route.abort('failed')
  })
  await begin(page, 'Picture Matching', 'Student 5')
  await finish(page, false)
  await expect(page.getByRole('heading', { name: 'Could not save your activity' })).toBeVisible()
  await page.getByRole('button', { name: 'Retry Save' }).click()
  await expect(page.getByRole('heading', { name: 'Activity Complete' })).toBeVisible()
  const earned = Number((await page.locator('.reward-summary .points').textContent())?.match(/\d+/)?.[0])
  await expect(page.getByText('Synced', { exact: true })).toBeVisible()
  await expect(page.locator('.reward-summary .coin-badge')).toHaveText('Total Coins: ' + earned)
  expect(submissions).toBeGreaterThanOrEqual(2)
})

test('teacher can add, archive and restore a fictional profile', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Teacher Portal' }).click()
  await page.getByLabel('Teacher PIN').fill('183726')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await page.getByRole('button', { name: 'Students', exact: true }).click()
  await page.getByRole('button', { name: 'Add Student' }).click()
  await page.getByRole('dialog').getByLabel('Display name').fill('Fictional Test Learner')
  await page.getByRole('button', { name: 'Save Student' }).click()
  const row = page.locator('.profile-row').filter({ hasText: 'Fictional Test Learner' })
  await row.getByRole('button', { name: 'Archive', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Archive', exact: true }).click()
  await row.getByRole('button', { name: 'Restore', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Restore', exact: true }).click()
  await expect(row.getByRole('button', { name: 'Archive', exact: true })).toBeVisible()
})

test('reconciles concurrent attempts in two tabs of the same browser', async ({ page, context }) => {
  const second = await context.newPage()
  await begin(page, 'Colour Recognition', 'Student 4')
  await begin(second, 'Number Recognition', 'Student 4')
  await Promise.all([finish(page), finish(second)])
  await expect(page.getByText('Synced', { exact: true })).toBeVisible()
  await expect(second.getByText('Synced', { exact: true })).toBeVisible()
  const earned = await Promise.all([page, second].map(async tab =>
    Number((await tab.locator('.reward-summary .points').textContent())?.match(/\d+/)?.[0])))
  for (const tab of [page, second]) await expect(tab.locator('.reward-summary .coin-badge')).toHaveText('Total Coins: ' + (earned[0] + earned[1]))
})

test('saves and synchronizes without Web Locks while keeping the coin total unknown', async ({ page, context }) => {
  await context.addInitScript(() => { Object.defineProperty(navigator, 'locks', { value: undefined }) })
  let snapshots = 0
  page.on('request', request => { if (request.url().endsWith('/coin-snapshot')) snapshots++ })
  await begin(page, 'Colour Recognition', 'Student 3')
  await finish(page)
  await expect(page.getByText('Synced', { exact: true })).toBeVisible()
  await expect(page.locator('.reward-summary .coin-badge')).toContainText('Total unknown')
  expect(snapshots).toBe(0)
})
