import { expect, test, type Page } from '@playwright/test'

async function expectDocumentShell(page: Page, width: number, height: number) {
  const shell = page.locator('main > .scene')
  const box = await shell.evaluate(element => {
    const rect = element.getBoundingClientRect()
    return { x: rect.x + scrollX, y: rect.y + scrollY, width: rect.width, height: rect.height }
  })
  expect(box.x).toBe(0)
  expect(box.y).toBe(0)
  expect(box.width).toBe(await page.evaluate(() => document.documentElement.clientWidth))
  expect(box.height).toBeGreaterThanOrEqual(height)
  await expect(shell).toHaveCSS('border-radius', '0px')
  await expect(shell).toHaveCSS('overflow-y', 'visible')
  await expect(shell.locator('.ui > .body')).toHaveCSS('overflow-y', 'visible')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  if (width <= 430) {
    const controls = await shell.locator('.header .right button').evaluateAll(buttons => buttons.map(button => {
      const { y, width, height } = button.getBoundingClientRect()
      return { y, width, height }
    }))
    expect(new Set(controls.map(control => control.y)).size).toBe(1)
    for (const control of controls) {
      expect(control.width).toBeGreaterThanOrEqual(48)
      expect(control.height).toBeGreaterThanOrEqual(48)
    }
  }
}

for (const [width, height] of [[1024, 768], [1366, 768], [1920, 1080], [360, 800], [390, 844], [430, 932]]) {
  test('shared shell and reachable roster at ' + width + 'x' + height, async ({ page }, info) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const entry = page.getByRole('button', { name: 'Start Learning' })
    await expect(entry).toBeVisible()
    await expectDocumentShell(page, width, height)
    const size = await entry.boundingBox()
    expect(size?.height).toBeGreaterThanOrEqual(48)
    await expect(page.locator('.hero')).toHaveJSProperty('complete', true)
    expect(await page.locator('.hero').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    await page.screenshot({ path: info.outputPath('welcome.png'), fullPage: true })
    await entry.click()
    await expect(page.getByRole('button', { name: /Student 5/ })).toBeVisible()
    await expectDocumentShell(page, width, height)
    if (width >= 1024) {
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height)
      await expect(page.locator('.student .coin-badge').last()).toBeInViewport({ ratio: 1 })
    }
    await page.screenshot({ path: info.outputPath('roster.png'), fullPage: true })

    const longName = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCD'
    const largeTotal = 123456789012345
    const profiles = Array.from({ length: 31 }, (_, i) => ({
      studentId: i === 30 ? 'ST005' : 'LAYOUT' + i,
      displayName: i === 30 ? longName : 'Layout Student ' + i,
      avatar: 'avatars/student-01.png',
    }))
    await page.route('**/api/students', route => route.fulfill({ json: profiles }))
    await page.route('**/api/students/coin-snapshot', route => route.fulfill({
      json: {
        profiles: profiles.map(profile => ({ ...profile, synchronizedPoints: largeTotal })),
        includedAttemptIds: [],
        fetchedAt: new Date().toISOString(),
      },
    }))
    await page.route('**/api/progress', route =>
      route.request().method() === 'POST' ? route.abort() : route.continue())
    await page.getByRole('button', { name: 'CeriaLearn Home' }).click()
    await entry.click()
    const last = page.getByRole('button', { name: new RegExp(longName) })
    const badge = last.locator('.coin-badge')
    await expect(badge).toHaveText('Coins: ' + largeTotal)
    await expectDocumentShell(page, width, height)
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(height)
    await last.scrollIntoViewIfNeeded()
    await expect(badge).toBeInViewport({ ratio: 1 })
    expect(await last.evaluate(card => ({
      cardFits: card.scrollWidth <= card.clientWidth,
      badgeFits: card.querySelector('.coin-badge')!.scrollWidth <= card.querySelector('.coin-badge')!.clientWidth,
    }))).toEqual({ cardFits: true, badgeFits: true })
    await last.click()
    await expect(page.getByRole('heading', { name: 'Choose an Activity' })).toBeVisible()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await expectDocumentShell(page, width, height)
    await page.getByRole('button', { name: 'Play Number Recognition' }).click()
    await expect(page.getByText(/Card 1 of/)).toBeVisible()
    await expectDocumentShell(page, width, height)
    await page.getByRole('button', { name: 'Skip to Practice' }).click()
    await expect(page.getByText('Question 1 of 5')).toBeVisible()
    await expectDocumentShell(page, width, height)
    for (let i = 0; i < 5; i++) {
      for (const option of await page.locator('button.option').all()) {
        await option.click()
        if (await page.getByText('✓ Well done!').isVisible()) break
      }
      await page.getByRole('button', { name: i === 4 ? 'Finish' : 'Next', exact: true }).click()
    }
    await expect(page.getByRole('heading', { name: 'Activity Complete' })).toBeVisible()
    await expectDocumentShell(page, width, height)
    await page.screenshot({ path: info.outputPath('completion.png'), fullPage: true })
    await page.getByRole('button', { name: 'CeriaLearn Home' }).click()
    await page.getByRole('button', { name: 'Teacher Portal' }).click()
    await expect(page.getByLabel('Teacher PIN')).toBeVisible()
    await expectDocumentShell(page, width, height)
    await page.getByLabel('Teacher PIN').fill('183726')
    await page.getByRole('button', { name: 'Unlock' }).click()
    await page.getByRole('button', { name: 'Students', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Add Student' })).toBeVisible()
    await expectDocumentShell(page, width, height)
    await page.getByRole('button', { name: 'Reports', exact: true }).click()
    await page.getByRole('combobox', { name: 'Student', exact: true }).selectOption('ST005')
    await expect(page.locator('.metric').filter({ hasText: 'Average Score' })).toBeVisible()
    await expectDocumentShell(page, width, height)
  })
}

test('keyboard focus, reduced motion and accessible control size on Welcome', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const start = page.getByRole('button', { name: 'Start Learning' })
  await expect(start).toHaveAccessibleName('Start Learning')
  expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(48)
  expect((await start.boundingBox())!.width).toBeGreaterThanOrEqual(48)
  await expect(page.locator('.sky-clouds .cloud').first()).toHaveCSS('animation-name', 'none')
  await page.getByRole('button', { name: 'Audio Settings' }).focus()
  await page.keyboard.press('Tab')
  await expect(start).toBeFocused()
  expect(await start.evaluate(button => {
    const style = getComputedStyle(button)
    return style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) > 0
  })).toBe(true)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Who is learning today?' })).toBeVisible()
})
