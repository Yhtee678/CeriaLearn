import { expect, test } from '@playwright/test'

for (const [width, height] of [[1024, 768], [1366, 768], [1920, 1080], [360, 800], [390, 844], [430, 932]]) {
  test('welcome and roster fit ' + width + 'x' + height, async ({ page }, info) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const entry = page.getByRole('button', { name: 'Start Learning' })
    await expect(entry).toBeVisible()
    const size = await entry.boundingBox()
    expect(size?.height).toBeGreaterThanOrEqual(48)
    await expect(page.locator('.hero')).toHaveJSProperty('complete', true)
    expect(await page.locator('.hero').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    await page.screenshot({ path: info.outputPath('welcome.png'), fullPage: true })
    await entry.click()
    await expect(page.getByRole('button', { name: /Student 5/ })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.screenshot({ path: info.outputPath('roster.png'), fullPage: true })
  })
}
