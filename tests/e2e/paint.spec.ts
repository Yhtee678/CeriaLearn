import { expect, test } from '@playwright/test'
import { defaultActivities } from '../../client/learning/content'

interface TraceEvent {
  name: string
  ts: number
  args?: { snapshot?: string }
}

for (const online of [true, false]) {
  for (const activity of defaultActivities(() => 0.5).list()) {
    test('paint: ' + activity.activityId + ' ' + (online ? 'online' : 'offline'), async ({ page, context, browser }, info) => {
      test.setTimeout(120_000)
      await page.setViewportSize({ width: 1366, height: 768 })
      await page.addInitScript(() => { Math.random = () => 0.5 })
      const cdp = await context.newCDPSession(page)
      const frames: TraceEvent[] = []
      cdp.on('Tracing.dataCollected', event => frames.push(...event.value as unknown as TraceEvent[]))
      const samples: number[] = []
      const positions: { x: number; y: number; outcome: 'correct' | 'retry' }[] = []
      await page.goto('/')
      await page.getByRole('button', { name: 'Sound Off' }).click()
      await page.getByRole('button', { name: 'Start Learning' }).click()
      await page.getByRole('button', { name: /Student 1/ }).click()
      await cdp.send('Tracing.start', { categories: 'blink.user_timing,disabled-by-default-devtools.screenshot' })
      for (let attempt = 0; attempt < 6; attempt++) {
        await context.setOffline(false)
        await page.getByRole('button', { name: 'Play ' + activity.title }).click()
        await expect(page.getByText(/Card 1 of/)).toBeVisible()
        if (!online) await context.setOffline(true)
        await page.getByRole('button', { name: 'Skip to Practice' }).click()
        const questions = activity.getQuestions()
        for (let i = 0; i < questions.length; i++) {
          const item = questions[i]
          const correct = item.options.findIndex(option => option.optionId === item.correctOptionId)
          const feedback = page.locator('.feedback')
          await feedback.scrollIntoViewIfNeeded()
          for (const outcome of ['retry', 'correct'] as const) {
            const option = page.locator('.option').nth(outcome === 'correct' ? correct : (correct + 1) % item.options.length)
            await option.evaluate((button, marker) => {
              button.addEventListener('click', () => performance.mark(marker), { capture: true, once: true })
            }, 'ceria-answer-' + positions.length)
            await option.click()
            const painted = outcome === 'correct' ? feedback : option
            await expect(painted).toHaveClass(outcome === 'correct' ? /good/ : /retry/)
            if (outcome === 'retry') await expect(page.locator('.hint-content')).toBeInViewport()
            const box = await painted.boundingBox()
            if (!box) throw new Error('Feedback cue has no rendered box')
            positions.push({ x: Math.floor(box.x + 32), y: Math.floor(box.y + box.height / 2), outcome })
            await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
          }
          await page.getByRole('button', { name: i === 4 ? 'Finish' : 'Next', exact: true }).click()
        }
        await expect(page.getByRole('heading', { name: 'Activity Complete' })).toBeVisible()
        if (attempt < 5) await page.getByRole('button', { name: 'Continue Learning', exact: true }).click()
      }
      const traceComplete = new Promise<void>(resolve => cdp.once('Tracing.tracingComplete', () => resolve()))
      await cdp.send('Tracing.end')
      await traceComplete
      const sorted = frames.sort((a, b) => a.ts - b.ts)
      const screenshots = sorted.filter(event => event.name === 'Screenshot' && event.args?.snapshot)
      for (const [sequence, position] of positions.entries()) {
        const start = sorted.find(event => event.name === 'ceria-answer-' + sequence)?.ts
        expect(start, 'click timestamp for sample ' + sequence).toBeDefined()
        const candidates = screenshots.filter(event => event.ts >= start! && event.ts < start! + 350_000)
        let firstPaint: number | undefined
        const observations = []
        const target = position.outcome === 'correct' ? [228, 241, 231] : [240, 236, 250]
        for (const event of candidates) {
          const pixel = await page.evaluate(async ({ image, point }) => {
            const bitmap = new Image()
            bitmap.src = 'data:image/jpeg;base64,' + image
            await bitmap.decode()
            const canvas = document.createElement('canvas')
            canvas.width = canvas.height = 1
            const drawing = canvas.getContext('2d')!
            drawing.drawImage(bitmap, Math.floor(point.x * bitmap.width / 1366), Math.floor(point.y * bitmap.height / 768), 1, 1, 0, 0, 1, 1)
            const [r, g, b] = drawing.getImageData(0, 0, 1, 1).data
            return { r, g, b, width: bitmap.width, height: bitmap.height }
          }, { image: event.args!.snapshot!, point: position })
          observations.push({ ...pixel, ms: (event.ts - start!) / 1000 })
          if ([pixel.r, pixel.g, pixel.b].every((value, index) => Math.abs(value - target[index]) <= 6)) {
            firstPaint = (event.ts - start!) / 1000
            break
          }
        }
        if (firstPaint === undefined) throw new Error('Missing feedback screenshot for sample ' + sequence + ' at ' + JSON.stringify({ position, observations }))
        samples.push(firstPaint)
      }
      const times = [...samples].sort((a, b) => a - b)
      const report = {
        activity: activity.activityId, online, viewport: '1366x768', browser: browser.version(), soundEnabled: true,
        samples, outcomes: positions.map(position => position.outcome),
        median: (times[29] + times[30]) / 2, p95: times[56], max: times[59],
        passRate: samples.filter(time => time <= 100).length / samples.length,
      }
      await info.attach('paint-samples.json', { body: JSON.stringify(report, null, 2), contentType: 'application/json' })
      expect(samples).toHaveLength(60)
      expect(report.max).toBeLessThanOrEqual(100)
    })
  }
}
