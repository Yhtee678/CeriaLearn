import { expect, it } from 'vitest'
import type { ActivityResult } from '../../shared/contracts'
import { defaultActivities } from './content'
import { LearningManager } from './session'
import { calculatePoints } from '../reward'

it('adapts the approved bank into balanced sessions with stable answers', () => {
  const activities = defaultActivities(() => 0.5).list()
  expect(activities.map(activity => activity.activityId)).toEqual(['colour', 'number', 'picture'])
  expect(activities.flatMap(activity => activity.questionBank)).toHaveLength(45)
  for (const activity of activities) {
    expect(activity.questionBank).toHaveLength(15)
    for (const type of ['T01', 'T02', 'T03']) {
      expect(activity.questionBank.filter(question => question.type.endsWith(type))).toHaveLength(5)
    }
    for (const question of activity.questionBank) {
      expect(question.prompt.trim()).not.toBe('')
      expect(question.options).toHaveLength(3)
      expect(new Set(question.options.map(option => option.optionId)).size).toBe(3)
      expect(question.options.filter(option => activity.evaluateAnswer(question, option.optionId))).toHaveLength(1)
    }
    const session = activity.getQuestions()
    expect(session.map(question => question.type.slice(-3))).toEqual(['T01', 'T01', 'T02', 'T02', 'T03'])
    expect(new Set(session.map(question => question.id)).size).toBe(5)
    expect(activity.getLearningCards(session).length).toBeGreaterThan(0)
    for (const question of session) {
      expect(question.options.filter(option => activity.evaluateAnswer(question, option.optionId))).toHaveLength(1)
    }
  }
})

it('preserves retry and review state and saves exactly one immutable result per completion', async () => {
  const writes: ActivityResult[] = []
  const manager = new LearningManager({
    registry: defaultActivities(() => 0.5),
    calculatePoints,
    activeStudent: async studentId => ({ studentId, displayName: 'Student 1', avatar: 'avatars/student-01.png' }),
    loadAssets: async assets => { expect(assets).toContain('learning/objects/apple.png') },
    recordResult: async result => {
      writes.push(result)
      if (writes.length === 1) throw new Error('storage failed')
    },
  })
  await manager.startActivity('ST001', 'number')
  const initial = manager.getSnapshot()!
  expect(manager.countBlock(1, initial.cards[0].conceptId)).toBe(false)
  expect(manager.countBlock(0, initial.cards[0].conceptId)).toBe(true)
  expect(manager.countBlock(0, initial.cards[0].conceptId)).toBe(false)
  manager.startPractice()
  const first = initial.questions[0]
  const wrong = first.options.find(option => option.optionId !== first.correctOptionId)!
  manager.reviewLearning()
  manager.startPractice()
  expect(manager.getSnapshot()?.questions[0]).toBe(first)
  expect(manager.submitAnswer(first.id, wrong.optionId)).toBe(false)
  manager.reviewLearning()
  manager.startPractice()
  expect(manager.getSnapshot()?.currentSelectedOptionId).toBe(wrong.optionId)
  expect(manager.getSnapshot()?.currentHintVisible).toBe(true)
  for (const question of initial.questions) {
    expect(manager.submitAnswer(question.id, question.correctOptionId)).toBe(true)
    expect(manager.submitAnswer(question.id, question.correctOptionId)).toBeUndefined()
    if (question === first) {
      manager.reviewLearning()
      manager.startPractice()
      expect(manager.getSnapshot()?.currentSelectedOptionId).toBe(first.correctOptionId)
      expect(manager.submitAnswer(first.id, wrong.optionId)).toBeUndefined()
    }
    await manager.nextQuestion(question.id)
  }
  expect(manager.getSnapshot()).toMatchObject({ status: 'COMPLETING', saveFailed: true })
  expect(manager.exitActivity()).toBe(false)
  await manager.retrySave()
  expect(writes[0]).toBe(writes[1])
  expect(writes[0]).toMatchObject({ score: 4, maxScore: 5, pointsEarned: 18 })
  expect(manager.getSnapshot()?.status).toBe('COMPLETED')
  await manager.tryAgain()
  expect(manager.getSnapshot()?.attemptId).not.toBe(initial.attemptId)
  expect(writes).toHaveLength(2)
  manager.startPractice()
  for (const question of manager.getSnapshot()!.questions) {
    expect(manager.submitAnswer(question.id, question.correctOptionId)).toBe(true)
    await manager.nextQuestion(question.id)
  }
  expect(writes).toHaveLength(3)
  expect(writes[2]).toMatchObject({ studentId: 'ST001', activityId: 'number', score: 5, maxScore: 5, pointsEarned: 20 })
  expect(writes[2].attemptId).not.toBe(writes[0].attemptId)
})
