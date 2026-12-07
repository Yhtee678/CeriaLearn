import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { defaultActivities } from '../../client/learning/content'

const referencePath = '.reference/CeriaLearn-Consolidated-UIUX-Handoff-v2.1/reference.html'
const beforePath = process.env.CERIA_VISUAL_BEFORE ?? '.reference/ui-before'
const compareCorrectedBaseline = process.env.CERIA_VISUAL_BEFORE_MODE === 'corrected-baseline'
const viewports = [[1024, 768], [1366, 768], [1920, 1080], [360, 800], [390, 844], [430, 932]]
const activities = defaultActivities(() => 0.5).list()
test.describe.configure({ mode: 'parallel' })
test.use({ trace: 'off' })

async function capture(page: Page, info: TestInfo, state: string, side: string) {
  await page.screenshot({ path: info.outputPath(state + '-' + side + '.png'), fullPage: true, animations: 'disabled' })
}

for (const [width, height] of viewports) {
  test('v8.9 comparison ' + width + 'x' + height, async ({ browser }, info) => {
    test.setTimeout(150_000)
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', baseURL: 'http://127.0.0.1:3100' })
    try {
      await context.addInitScript(() => { Math.random = () => 0.5 })
      const reference = await context.newPage()
      const app = await context.newPage()
      await reference.route('**/v89-reference', route => route.fulfill({ path: referencePath, contentType: 'text/html; charset=utf-8' }))
      await app.route('**/api/progress', route => route.request().method() === 'POST' ? route.abort() : route.continue())
      await reference.goto('/v89-reference')
      await app.goto('/')
      let beforeStudentWidth: number | undefined
      if (existsSync(beforePath + '/index.html')) {
        const before = await context.newPage()
        await before.route('**/ui-before', route => route.fulfill({ path: beforePath + '/index.html', contentType: 'text/html' }))
        await before.route('**/assets/*', route => route.fulfill({ path: resolve(beforePath, 'assets', new URL(route.request().url()).pathname.split('/').pop()!) }))
        await before.goto('/ui-before')
        await capture(before, info, 'welcome', 'before')
        await before.getByRole('button', { name: 'Start Learning' }).click()
        await expect(before.locator('.student')).toHaveCount(5)
        beforeStudentWidth = (await before.locator('.student').first().boundingBox())?.width
        await capture(before, info, 'roster', 'before')
        await before.locator('.student').first().click()
        await capture(before, info, 'activities', 'before')
        await before.getByRole('button', { name: 'Play Number Recognition' }).click()
        await expect(before.getByText(/Card 1 of/)).toBeVisible()
        await capture(before, info, 'number-learn', 'before')
        await before.getByRole('button', { name: 'Skip to Practice' }).click()
        await capture(before, info, 'number-practice', 'before')
        await before.close()
      }
      await capture(reference, info, 'welcome', 'prototype')
      await capture(app, info, 'welcome', 'production')
      const startControl = app.getByRole('button', { name: 'Start Learning' })
      const proportions = await startControl.evaluate(button => ({
        height: button.getBoundingClientRect().height,
        font: Number.parseFloat(getComputedStyle(button).fontSize),
      }))
      expect(proportions.height).toBeGreaterThanOrEqual(48)
      expect(proportions.font / proportions.height).toBeGreaterThanOrEqual(.32)
      await expect(app.locator('.hero')).toHaveCSS('object-fit', 'contain')
      await reference.getByRole('button', { name: /Start Learning/ }).click()
      await app.getByRole('button', { name: 'Start Learning' }).click()
      await expect(app.locator('.student')).toHaveCount(5)
      if (width >= 1600 && beforeStudentWidth) {
        const productionWidth = (await app.locator('.student').first().boundingBox())!.width
        if (compareCorrectedBaseline) expect(productionWidth).toBe(beforeStudentWidth)
        else expect(productionWidth).toBeGreaterThan(beforeStudentWidth)
      }
      await expect(app.locator('.header').getByRole('button', { name: 'Home', exact: true })).toBeVisible()
      await capture(reference, info, 'roster', 'prototype')
      await capture(app, info, 'roster', 'production')
      await reference.locator('.student').first().click()
      await app.locator('.student').first().click()
      await expect(app.locator('.activity-profile')).toContainText('Ready to learn?')
      await capture(reference, info, 'activities', 'prototype')
      await capture(app, info, 'activities', 'production')
      if (width >= 1024) expect(await app.evaluate(() => document.documentElement.scrollHeight)).toBe(height)

      for (const activity of (width === 1366 ? activities : [activities[1]])) {
        const activityIndex = activities.indexOf(activity)
        await reference.locator('.activity').nth(activityIndex).getByRole('button').click()
        await app.getByRole('button', { name: 'Play ' + activity.title }).click()
        await expect(app.getByText(/Card 1 of/)).toBeVisible()
        await expect(app.getByRole('button', { name: 'Listen to this word' })).toBeDisabled()
        await capture(reference, info, activity.activityId + '-learn', 'prototype')
        await capture(app, info, activity.activityId + '-learn', 'production')
        if (activity.activityId === 'number') {
          const blocks = app.locator('.countblock')
          for (let i = 0; i < await blocks.count(); i++) {
            await expect(blocks.nth(i)).toHaveClass(/current/)
            await blocks.nth(i).click()
            await reference.locator('.countblock').nth(i).click()
          }
          await expect(app.locator('.live-counter')).toHaveClass(/complete/)
          if (width >= 1024) expect(await app.evaluate(() => document.documentElement.scrollHeight)).toBe(height)
          await capture(reference, info, 'count-complete', 'prototype')
          await capture(app, info, 'count-complete', 'production')
          await app.getByRole('button', { name: 'Count again' }).click()
          await expect(app.locator('.another-example')).toHaveCount(0)
        }
        if (width >= 1024) expect(await app.evaluate(() => document.documentElement.scrollHeight)).toBe(height)
        if (activity.activityId === 'number') {
          await reference.locator('.header').getByRole('button', { name: /Back/ }).click()
          await app.locator('.header').getByRole('button', { name: 'Back' }).click()
          await capture(reference, info, 'exit-confirmation', 'prototype')
          await capture(app, info, 'exit-confirmation', 'production')
          await reference.getByRole('button', { name: 'Keep learning' }).click()
          await app.getByRole('button', { name: 'Keep Learning' }).click()
        }
        await reference.getByRole('button', { name: 'Skip to Practice' }).click()
        await app.getByRole('button', { name: 'Skip to Practice' }).click()
        const seen = new Set<string>()
        const questions = activity.getQuestions()
        for (const [i, question] of questions.entries()) {
          const correct = question.options.findIndex(option => option.optionId === question.correctOptionId)
          const wrong = (correct + 1) % 3
          await expect(app.getByRole('heading', { name: question.prompt })).toBeVisible()
          await expect(reference.getByRole('heading', { name: question.prompt })).toBeVisible()
          await expect(app.locator('.stimulus')).toHaveCount(question.stimulus.kind === 'text' ? 0 : 1)
          if (!seen.has(question.type)) {
            await app.locator('.option').nth(wrong).click()
            await reference.locator('.option').nth(wrong).click()
            await expect(app.locator('.hint-content')).toBeVisible()
            await expect(app.locator('.option.retry')).toHaveCSS('color', 'rgb(31, 42, 68)')
            await capture(reference, info, question.type + '-hint', 'prototype')
            await capture(app, info, question.type + '-hint', 'production')
            if (i === 0) {
              await app.getByRole('button', { name: 'Back to Learn' }).click()
              await app.getByRole('button', { name: 'Resume Practice' }).click()
              await expect(app.locator('.option.retry')).toBeVisible()
            }
            seen.add(question.type)
          }
          await app.locator('.option').nth(correct).click()
          await reference.locator('.option').nth(correct).click()
          await expect(app.locator('.option.correct')).toBeDisabled()
          if (width >= 1024) expect(await app.evaluate(() => document.documentElement.scrollHeight)).toBe(height)
          if (i === 0) {
            await capture(reference, info, activity.activityId + '-solved', 'prototype')
            await capture(app, info, activity.activityId + '-solved', 'production')
          }
          const next = i === questions.length - 1 ? 'Finish' : /Next/
          await app.getByRole('button', { name: next }).click()
          await reference.getByRole('button', { name: next }).click()
        }
        await expect(app.getByRole('heading', { name: 'Activity Complete' })).toBeAttached()
        await capture(reference, info, activity.activityId + '-complete', 'prototype')
        await capture(app, info, activity.activityId + '-complete', 'production')
        if (width >= 1024) expect(await app.evaluate(() => document.documentElement.scrollHeight)).toBe(height)
        await app.getByRole('button', { name: 'Continue Learning' }).click()
        await reference.getByRole('button', { name: 'Continue Learning' }).click()
      }
      await app.getByRole('button', { name: 'Audio Settings' }).click()
      await reference.getByRole('button', { name: 'Audio Settings' }).click()
      await capture(reference, info, 'audio-settings', 'prototype')
      await capture(app, info, 'audio-settings', 'production')
      await app.getByRole('button', { name: 'Done' }).click()
      await reference.getByRole('button', { name: 'Done' }).click()
      await app.locator('.header').getByRole('button', { name: 'Home', exact: true }).click()
      await reference.locator('.header').getByRole('button', { name: 'Home', exact: true }).click()
      await app.getByRole('button', { name: 'Teacher Portal' }).click()
      await reference.getByRole('button', { name: 'Teacher Portal' }).click()
      await expect(app.getByLabel('Teacher PIN')).toBeVisible()
      await capture(reference, info, 'teacher-pin', 'prototype')
      await capture(app, info, 'teacher-pin', 'production')
      await app.getByLabel('Teacher PIN').fill('183726')
      await reference.getByLabel('Teacher PIN').fill('123456')
      await app.getByRole('button', { name: 'Unlock' }).click()
      await reference.getByRole('button', { name: 'Unlock portal' }).click()
      await reference.getByRole('button', { name: 'Students', exact: true }).click()
      await expect(app.getByRole('heading', { name: 'Learning Reports' })).toBeVisible()
      await app.getByRole('button', { name: 'Students', exact: true }).click()
      await expect(app.getByRole('heading', { name: 'Student Management' })).toBeVisible()
      await capture(reference, info, 'teacher-students', 'prototype')
      await capture(app, info, 'teacher-students', 'production')
      await app.getByRole('button', { name: 'Add Student' }).click()
      await reference.getByRole('button', { name: /Add Student/ }).click()
      await capture(reference, info, 'teacher-profile-form', 'prototype')
      await capture(app, info, 'teacher-profile-form', 'production')
      await reference.getByRole('button', { name: 'Cancel' }).click()
      await app.getByRole('button', { name: 'Cancel' }).click()
      await reference.locator('.profile-row').first().getByRole('button', { name: 'Archive', exact: true }).click()
      await app.locator('.profile-row').first().getByRole('button', { name: 'Archive', exact: true }).click()
      await capture(reference, info, 'teacher-archive', 'prototype')
      await capture(app, info, 'teacher-archive', 'production')
      await reference.getByRole('button', { name: 'Cancel' }).click()
      await app.getByRole('button', { name: 'Cancel' }).click()
      await reference.getByRole('button', { name: 'Reports', exact: true }).click()
      await app.getByRole('button', { name: 'Reports', exact: true }).click()
      await reference.getByRole('combobox').selectOption('2')
      await app.getByRole('combobox', { name: 'Student', exact: true }).selectOption('ST002')
      await expect(app.getByRole('heading', { name: 'Activity History' })).toBeVisible()
      await capture(reference, info, 'teacher-reports', 'prototype')
      await capture(app, info, 'teacher-reports', 'production')
    } finally {
      await context.close()
    }
  })
}
