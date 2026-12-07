import { expect, test } from '@playwright/test'
import { defaultActivities } from '../../client/learning/content'

test('records separate media onset and orders correct effect before feedback voice', async ({ page }, info) => {
  const activity = defaultActivities(() => 0.5).get('colour')!
  const question = activity.getQuestions()[0]
  const correct = question.options.findIndex(option => option.optionId === question.correctOptionId)
  await page.addInitScript(() => { Math.random = () => 0.5 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Sound Off' }).click()
  await page.getByRole('button', { name: 'Start Learning' }).click()
  await page.getByRole('button', { name: /Student 2/ }).click()
  await page.getByRole('button', { name: 'Play Colour Recognition' }).click()
  await page.getByRole('button', { name: 'Skip to Practice' }).click()
  const option = page.locator('.option').nth(correct)
  await option.evaluate(button => {
    const samples: { media: number; event: string; ms: number; duration: number; time: number; source: string }[] = []
    const play = HTMLMediaElement.prototype.play
    button.addEventListener('click', () => {
      const start = performance.now()
      let media = 0
      HTMLMediaElement.prototype.play = function() {
        const id = ++media
        for (const event of ['playing', 'ended', 'pause', 'error', 'loadedmetadata']) {
          this.addEventListener(event, () => samples.push({ media: id, event, ms: performance.now() - start, duration: this.duration, time: this.currentTime, source: this.currentSrc }), { once: true })
        }
        return play.call(this)
      }
      Object.assign(window, { ceriaAudioSamples: samples })
    }, { capture: true, once: true })
  })
  await option.click()
  await expect(page.locator('.feedback')).toHaveClass(/good/)
  const read = () => page.evaluate(() => (window as unknown as Record<string, { media: number; event: string; ms: number }[]>).ceriaAudioSamples)
  await expect.poll(async () => (await read()).some(sample => sample.media === 2 && sample.event === 'playing')).toBe(true)
  const samples = await read()
  await info.attach('media-events.json', { body: JSON.stringify(samples, null, 2), contentType: 'application/json' })
  const effectPlaying = samples.find(sample => sample.media === 1 && sample.event === 'playing')!
  const effectEnded = samples.find(sample => sample.media === 1 && sample.event === 'ended')!
  const voicePlaying = samples.find(sample => sample.media === 2 && sample.event === 'playing')!
  expect(effectPlaying, JSON.stringify(samples)).toBeDefined()
  const effectPaused = samples.find(sample => sample.media === 1 && sample.event === 'pause')
  // A stalled media clock can hit the production timeout. It must stop before voice starts.
  const effectStopped = effectEnded ?? effectPaused
  expect(effectStopped, JSON.stringify(samples)).toBeDefined()
  if (!effectEnded) expect(effectStopped!.ms).toBeGreaterThanOrEqual(2400)
  expect(effectPlaying.ms).toBeLessThan(effectStopped!.ms)
  expect(effectStopped!.ms).toBeLessThan(voicePlaying.ms)
})
