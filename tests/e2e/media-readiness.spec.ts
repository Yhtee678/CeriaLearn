import { expect, test } from '@playwright/test'

test('warms the next screen selectively and reuses media across cold and warm navigation', async ({ page }, info) => {
  const requests = new Map<string, number>()
  page.on('request', request => {
    const path = new URL(request.url()).pathname
    requests.set(path, (requests.get(path) ?? 0) + 1)
  })
  await page.goto('/')
  await expect.poll(() => requests.get('/media/avatars/student-05.png')).toBe(1)
  expect(requests.has('/media/covers/number.webp')).toBe(false)
  expect(requests.has('/media/hero/celebration.png')).toBe(false)
  expect(requests.has('/api/students')).toBe(false)
  await page.getByRole('button', { name: 'Start Learning' }).click()
  await expect(page.locator('.student')).toHaveCount(5)
  await expect.poll(() => requests.get('/media/covers/number.webp')).toBe(1)
  await expect.poll(() => page.locator('.student img').first().getAttribute('src')).toMatch(/^blob:/)
  await page.getByRole('button', { name: /Student 1/ }).click()
  await expect(page.locator('.activity img').nth(1)).toHaveAttribute('src', /^blob:/)
  expect(requests.get('/media/covers/number.webp')).toBe(1)
  expect(requests.get('/api/students')).toBe(1)

  await page.getByRole('button', { name: 'Play Number Recognition' }).click()
  await expect(page.getByText(/Card 1 of/)).toBeVisible()
  await expect.poll(() => requests.get('/media/hero/celebration.png')).toBe(1)
  await expect.poll(() => requests.get('/media/audio/sfx/celebration-jingle.mp3')).toBe(1)
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Leave Activity' }).click()
  await page.getByRole('button', { name: 'Change Student' }).click()
  await expect(page.locator('.student')).toHaveCount(5)
  expect(requests.get('/media/avatars/student-05.png')).toBe(1)
  const timings = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(entry => /\/(media|api)\//.test(entry.name))
    .map(entry => ({ path: new URL(entry.name).pathname, start: entry.startTime, duration: entry.duration,
      transferSize: (entry as PerformanceResourceTiming).transferSize })))
  await info.attach('navigation-resource-timing.json', { body: JSON.stringify(timings, null, 2), contentType: 'application/json' })
})

test('shows a localized roster wait on a slow connection', async ({ page }) => {
  let release!: () => void
  const wait = new Promise<void>(resolve => { release = resolve })
  await page.route('**/api/students', async route => { await wait; await route.continue() })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start Learning' }).click()
  await expect(page.getByText('Loading students…')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Who is learning today?' })).toBeVisible()
  expect(await page.locator('.student').count()).toBe(0)
  release()
  await expect(page.locator('.student')).toHaveCount(5)
})

test('a slow celebration image never gates session entry', async ({ page }) => {
  let release!: () => void
  const delay = new Promise<void>(resolve => { release = resolve })
  await page.route('**/media/hero/celebration.png', async route => { await delay; await route.continue() })
  try {
    await page.goto('/')
    await page.getByRole('button', { name: 'Start Learning' }).click()
    await page.getByRole('button', { name: /Student 1/ }).click()
    const celebration = page.waitForRequest('**/media/hero/celebration.png')
    await page.getByRole('button', { name: 'Play Number Recognition' }).click()
    await expect(page.getByText(/Card 1 of/)).toBeVisible()
    await celebration
  } finally {
    release()
  }
})
