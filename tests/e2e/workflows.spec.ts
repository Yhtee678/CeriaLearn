import { expect, test, type Page } from '@playwright/test'

import type { ActivityResult, LocalProgressRecord } from '../../shared/contracts'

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
  expect((await (await page.request.get('/api/students')).json()).map((profile: { displayName: string }) => profile.displayName))
    .not.toContain('Fictional Test Learner')
  await row.getByRole('button', { name: 'Restore', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Restore', exact: true }).click()
  await expect(row.getByRole('button', { name: 'Archive', exact: true })).toBeVisible()
  expect((await (await page.request.get('/api/students')).json()).map((profile: { displayName: string }) => profile.displayName))
    .toContain('Fictional Test Learner')

  // The visual comparisons reuse the test server's seeded active roster.
  await row.getByRole('button', { name: 'Archive', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Archive', exact: true }).click()
  await expect(row.getByRole('button', { name: 'Restore', exact: true })).toBeVisible()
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
test('recovers multiple pending results after backend outage and reload across independent contexts', async ({ page, browser }) => {
  const learner = await page.context().newPage()
  const reportContext = await browser.newContext()
  const report = await reportContext.newPage()
  const posted = new Set<string>()
  const before = await page.request.post('/api/students/coin-snapshot', { data: { attemptIds: [] } })
  const initial = (await before.json()).profiles.find((profile: { studentId: string }) => profile.studentId === 'ST002').synchronizedPoints
  await page.context().route('**/api/progress', async route => {
    if (route.request().method() !== 'POST') return route.continue()
    posted.add(route.request().postDataJSON().attemptId)
    return route.fulfill({ status: 503 })
  })
  try {
    await begin(page, 'Picture Matching', 'Student 2')
    await finish(page)
    await begin(learner, 'Colour Recognition', 'Student 2')
    await finish(learner)
    await expect.poll(() => posted.size).toBe(2)
    await report.goto(new URL('/', page.url()).href)
    await report.getByRole('button', { name: 'Teacher Portal' }).click()
    await report.getByLabel('Teacher PIN').fill('183726')
    await report.getByRole('button', { name: 'Unlock' }).click()
    await report.getByRole('combobox', { name: 'Student', exact: true }).selectOption('ST002')
    await expect(report.locator('.metric').filter({ hasText: 'Total Points' }).locator('strong')).toHaveText(String(initial))
    await expect(report.getByRole('cell', { name: 'Picture Matching', exact: true })).toHaveCount(0)
    await expect(report.getByRole('cell', { name: 'Colour Recognition', exact: true })).toHaveCount(0)
    const localPoints = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open('cerialearn-local')
        open.onsuccess = () => resolve(open.result)
        open.onerror = () => reject(open.error)
      })
      try {
        const get = db.transaction('progressRecords').objectStore('progressRecords').getAll()
        return await new Promise<number>((resolve, reject) => {
          get.onsuccess = () => resolve(get.result.reduce((sum, record) => sum + record.result.pointsEarned, 0))
          get.onerror = () => reject(get.error)
        })
      } finally { db.close() }
    })
    await learner.close()
    await page.context().unroute('**/api/progress')
    await page.reload()
    await expect.poll(async () => {
      const response = await page.request.post('/api/students/coin-snapshot', { data: { attemptIds: [...posted] } })
      return (await response.json()).includedAttemptIds.length
    }, { timeout: 9000 }).toBe(2)
    await report.getByRole('combobox', { name: 'Student', exact: true }).selectOption('ST001')
    await report.getByRole('combobox', { name: 'Student', exact: true }).selectOption('ST002')
    await expect(report.getByRole('cell', { name: 'Picture Matching', exact: true })).toBeVisible()
    await expect(report.getByRole('cell', { name: 'Colour Recognition', exact: true })).toBeVisible()
    await expect(report.locator('.metric').filter({ hasText: 'Total Points' }).locator('strong')).toHaveText(String(initial + localPoints))
    const rows = report.locator('tbody tr')
    await expect(report.locator('.metric').filter({ hasText: 'Attempts' }).locator('strong')).toHaveText(String(await rows.count()))
    const ratios = (await rows.locator('td:nth-child(2)').allTextContents()).map(score => {
      const [correct, total] = score.split('/').map(Number)
      return correct / total
    })
    const average = 100 * ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length
    await expect(report.locator('.metric').filter({ hasText: 'Average Score' }).locator('strong')).toHaveText(average.toFixed(1) + '%')
    await report.goto(new URL('/', page.url()).href)
    await report.getByRole('button', { name: 'Start Learning' }).click()
    await expect(report.getByRole('button', { name: /Student 2/ }).locator('.coin-badge')).toHaveText('Coins: ' + (initial + localPoints))
  } finally { await reportContext.close() }
})

async function holdProgressLock(holder: Page) {
  await holder.evaluate(() => new Promise<void>(resolve => {
    void navigator.locks.request('cerialearn-progress', () => {
      resolve()
      return new Promise<void>(() => {})
    })
  }))
  return () => holder.close()
}

async function records(page: Page): Promise<LocalProgressRecord[]> {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('cerialearn-local')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const get = db.transaction('progressRecords').objectStore('progressRecords').getAll()
      db.close()
      get.onerror = () => reject(get.error)
      get.onsuccess = () => resolve(get.result)
    }
  }))
}

test('completion waits for an already-held reconciliation lock then saves after release', async ({ page, context }) => {
  await begin(page, 'Number Recognition', 'Student 1')
  const holder = await context.newPage()
  await holder.goto('/')
  const release = await holdProgressLock(holder)
  try {
    await finish(page, false)
    await expect(page.getByRole('heading', { name: 'Saving your activity…' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Activity Complete' })).toHaveCount(0)
  } finally {
    await release()
  }
  await expect(page.getByRole('heading', { name: 'Activity Complete' })).toBeVisible()
})

test('completion lock timeout preserves the attempt and rewards exactly once after Retry Save', async ({ page, context }) => {
  const attemptId = crypto.randomUUID()
  const posts: ActivityResult[] = []
  const snapshot = (attemptIds: string[]) => page.request.post('/api/students/coin-snapshot', { data: { attemptIds } })
  const initial = (await (await snapshot([])).json()).profiles.find((profile: { studentId: string }) => profile.studentId === 'ST001').synchronizedPoints
  await page.addInitScript(id => { crypto.randomUUID = () => id }, attemptId)
  page.on('request', request => {
    if (request.url().endsWith('/api/progress') && request.method() === 'POST') posts.push(request.postDataJSON())
  })
  await begin(page, 'Number Recognition', 'Student 1')
  const holder = await context.newPage()
  await holder.goto('/')
  const release = await holdProgressLock(holder)
  try {
    await finish(page, false)
    await expect(page.getByRole('heading', { name: 'Saving your activity…' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Could not save your activity' })).toBeVisible({ timeout: 9000 })
    await expect(page.getByRole('heading', { name: 'Activity Complete' })).toHaveCount(0)
    expect(await records(page)).toEqual([])
    expect(posts).toEqual([])
    expect(await page.evaluate(async () => (await navigator.locks.query()).pending)).toEqual([])
  } finally {
    await release()
  }
  await page.getByRole('button', { name: 'Retry Save' }).click()
  await expect(page.getByRole('heading', { name: 'Activity Complete' })).toBeVisible()
  const committed = await records(page)
  expect(committed).toHaveLength(1)
  const result = committed[0].result
  expect(result.attemptId).toBe(attemptId)
  await expect(page.locator('.reward-summary .points')).toHaveText(`You earned ${result.pointsEarned} Coins!`)
  await expect(page.getByText('Synced', { exact: true })).toBeVisible()
  await expect(page.locator('.reward-summary .coin-badge')).toHaveText('Total Coins: ' + (initial + result.pointsEarned))
  expect(posts).toEqual([result])
  const final = await (await snapshot([attemptId])).json()
  expect(final.includedAttemptIds).toEqual([attemptId])
  expect(final.profiles.find((profile: { studentId: string }) => profile.studentId === 'ST001').synchronizedPoints).toBe(initial + result.pointsEarned)
})

test('background lock timeout leaves pending progress intact and the worker recovers', async ({ page, context }) => {
  const errors: Error[] = []
  page.on('pageerror', error => errors.push(error))
  await page.addInitScript(() => {
    const request = navigator.locks.request.bind(navigator.locks)
    const reasons: string[] = []
    Object.assign(window, { lockTimeoutReasons: reasons })
    navigator.locks.request = ((name: string, options: LockOptions, callback: LockGrantedCallback<unknown>) => {
      options.signal?.addEventListener('abort', () => reasons.push(options.signal!.reason.name), { once: true })
      return request(name, options, callback)
    }) as typeof request
  })
  await begin(page, 'Number Recognition', 'Student 1')
  const holder = await context.newPage()
  await holder.goto('/')
  await context.setOffline(true)
  await finish(page)
  await expect(page.getByText('Saved on this device · Waiting to sync')).toBeVisible()
  const pending = await records(page)
  expect(pending).toHaveLength(1)
  const release = await holdProgressLock(holder)
  try {
    await context.setOffline(false)
    await expect.poll(() => page.evaluate(() => Reflect.get(window, 'lockTimeoutReasons')), { timeout: 9000 })
      .toEqual(['ProgressLockTimeoutError', 'ProgressLockTimeoutError'])
    expect(await records(page)).toEqual(pending)
    await expect(page.getByText('Synced', { exact: true })).toHaveCount(0)
  } finally {
    await release()
  }
  await expect(page.getByText('Synced', { exact: true })).toBeVisible({ timeout: 8000 })
  expect(await records(page)).toMatchObject([{ result: pending[0].result, syncStatus: 'SYNCED' }])
  expect(errors).toEqual([])
})

test('teacher reports preserve historical results for an unregistered activity', async ({ page }) => {
  const response = await page.request.post('/api/progress', { data: {
    attemptId: crypto.randomUUID(), studentId: 'ST003', activityId: 'shape',
    score: 5, maxScore: 5, pointsEarned: 20, completionTime: new Date().toISOString(),
  } })
  expect(response.status()).toBe(201)
  await page.goto('/')
  await page.getByRole('button', { name: 'Teacher Portal' }).click()
  await page.getByLabel('Teacher PIN').fill('183726')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await page.getByRole('combobox', { name: 'Student', exact: true }).selectOption('ST003')
  await expect(page.getByRole('cell', { name: 'shape', exact: true })).toBeVisible()
})
