import { expect, test } from '@playwright/test'
import { defaultActivities } from '../../client/learning/content'

test('media fallback stops the effect before playing feedback voice', async ({ page }, info) => {
  const activity = defaultActivities(() => 0.5).get('colour')!
  const question = activity.getQuestions()[0]
  const correct = question.options.findIndex(option => option.optionId === question.correctOptionId)
  await page.addInitScript(() => { Math.random = () => 0.5; Object.defineProperty(window, 'AudioContext', { value: undefined }) })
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

  if (!effectEnded) expect(effectStopped!.ms).toBeLessThan(4500)
  expect(effectPlaying.ms).toBeLessThan(effectStopped!.ms)
  expect(effectStopped!.ms).toBeLessThan(voicePlaying.ms)
})

test('schedules decoded feedback voice immediately after the original SFX', async ({ page }, info) => {
  await page.addInitScript(() => {
    Math.random = () => 0.5
    const starts: Array<{ scheduled: number; duration: number; clock: number; trailingSilence: number }> = []
    Object.assign(window, { feedbackStarts: starts })
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(when = 0, offset = 0, duration?) {
      const buffer = this.buffer!
      const samples = buffer.getChannelData(0)
      let last = samples.length - 1
      while (last >= 0 && Math.abs(samples[last]) < .006) last--
      starts.push({ scheduled: when, duration: buffer.duration, clock: this.context.currentTime,
        trailingSilence: (samples.length - 1 - last) / buffer.sampleRate })
      if (duration === undefined) return start.call(this, when, offset)
      return start.call(this, when, offset, duration)
    }
  })
  const question = defaultActivities(() => 0.5).get('colour')!.getQuestions()[0]
  await page.goto('/')
  await page.getByRole('button', { name: 'Sound Off' }).click()
  await page.getByRole('button', { name: 'Start Learning' }).click()
  await page.getByRole('button', { name: /Student 2/ }).click()
  const ready = page.waitForResponse(response => response.url().endsWith('/audio/feedback/correct.mp3') && response.ok())
  await page.getByRole('button', { name: 'Play Colour Recognition' }).click()
  await (await ready).finished()
  await page.getByRole('button', { name: 'Skip to Practice' }).click()
  await page.locator('.option').nth(question.options.findIndex(option => option.optionId === question.correctOptionId)).click()
  const read = () => page.evaluate(() => (window as unknown as { feedbackStarts: Array<{ scheduled: number; duration: number; clock: number; trailingSilence: number }> }).feedbackStarts)
  await expect.poll(async () => (await read()).length).toBe(2)
  const [effect, voice] = await read()
  const gapMs = (voice.scheduled - effect.scheduled - effect.duration) * 1000
  expect(Math.abs(gapMs)).toBeLessThan(1)
  await info.attach('decoded-timing.json', { body: JSON.stringify({ effect, voice, gapMs }, null, 2), contentType: 'application/json' })

})
