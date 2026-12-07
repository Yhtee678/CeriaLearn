import type { ActivityResult, StudentProfile } from '../../shared/contracts'
import type { Activity, ActivityRegistry, Card, Question } from './content'

export interface LearningSession {
  readonly phase: 'LEARN' | 'PRACTISE'
  readonly status: 'IN_PROGRESS' | 'COMPLETING' | 'COMPLETED'
  readonly attemptId: string
  readonly student: Readonly<StudentProfile>
  readonly activity: Activity
  readonly cards: readonly Card[]
  readonly questions: readonly Question[]
  readonly currentCardIndex: number
  readonly currentCount: number
  readonly currentQuestionIndex: number
  readonly currentSelectedOptionId?: string
  readonly currentQuestionCorrect: boolean
  readonly currentHintVisible: boolean
  readonly attemptsOnCurrentQuestion: number
  readonly hasStartedPractice: boolean
  readonly score: number
  readonly result?: ActivityResult
  readonly saveFailed?: boolean
}

export function calculatePoints(score: number, maxScore: number) {
  if (!Number.isSafeInteger(score) || !Number.isSafeInteger(maxScore) || score < 0 ||
      maxScore < 1 || score > maxScore || !Number.isSafeInteger(10 + 2 * score)) {
    throw new RangeError('Invalid activity score')
  }
  return 10 + 2 * score
}

interface LearningDependencies {
  registry: ActivityRegistry
  loadAssets: (assets: readonly string[]) => Promise<void>
  loadAudio?: (assets: readonly string[]) => Promise<void>
  recordResult: (result: ActivityResult) => Promise<void>
  activeStudent: (id: string) => Promise<StudentProfile | undefined>
}

export class LearningManager {
  private snapshot: LearningSession | null = null
  private preparing = false
  private readonly listeners = new Set<() => void>()

  constructor(private readonly dependencies: LearningDependencies) {}

  getSnapshot = () => this.snapshot

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private publish(state: LearningSession | null) {
    this.snapshot = state ? Object.freeze(state) : null
    for (const listener of this.listeners) listener()
  }

  async startActivity(studentId: string, activityId: string) {
    if (this.preparing || (this.snapshot && this.snapshot.status !== 'COMPLETED')) return
    this.preparing = true
    try {
      const activity = this.dependencies.registry.get(activityId)
      const student = await this.dependencies.activeStudent(studentId)
      if (!activity || !student) throw new Error('Choose an active student and activity.')
      const questions = activity.getQuestions()
      const cards = activity.getLearningCards(questions)
      const visuals = [
        ...questions.flatMap(question => [question.stimulus, ...question.options, question.hint.visual]),
        ...cards.flatMap(card => [card.visual, card.example]),
      ]
      const assets = [...new Set(visuals.flatMap(item => item?.asset ? [item.asset] : []))]
      void this.dependencies.loadAudio?.([
        ...questions.map(question => question.instructionAudio), ...cards.map(card => card.audio),
        'audio/sfx/button-click.mp3', 'audio/sfx/correct.mp3', 'audio/sfx/retry.mp3',
        'audio/feedback/correct.mp3', 'audio/feedback/retry.mp3', 'audio/sfx/celebration-jingle.mp3',
      ]).catch(() => {})
      await this.dependencies.loadAssets(assets)
      this.publish({
        student: Object.freeze({ ...student }), activity, questions, cards, attemptId: crypto.randomUUID(),
        phase: 'LEARN', status: 'IN_PROGRESS', currentCardIndex: 0, currentCount: 0, currentQuestionIndex: 0,
        currentQuestionCorrect: false, currentHintVisible: false, attemptsOnCurrentQuestion: 0,
        hasStartedPractice: false, score: 0,
      })
    } finally {
      this.preparing = false
    }
  }

  changeCard(offset: -1 | 1) {
    const state = this.snapshot
    if (state?.status !== 'IN_PROGRESS' || state.phase !== 'LEARN') return
    const currentCardIndex = state.currentCardIndex + offset
    if (currentCardIndex >= 0 && currentCardIndex < state.cards.length) {
      this.publish({ ...state, currentCardIndex, currentCount: 0 })
    }
  }

  startPractice() {
    const state = this.snapshot
    if (state?.status === 'IN_PROGRESS' && state.phase === 'LEARN') {
      this.publish({ ...state, phase: 'PRACTISE', hasStartedPractice: true })
    }
  }

  reviewLearning() {
    const state = this.snapshot
    if (state?.status === 'IN_PROGRESS' && state.phase === 'PRACTISE') {
      this.publish({ ...state, phase: 'LEARN', currentCardIndex: 0, currentCount: 0 })
    }
  }

  countBlock(index: number, conceptId: string) {
    const state = this.snapshot
    if (state?.status !== 'IN_PROGRESS' || state.phase !== 'LEARN') return false
    const card = state.cards[state.currentCardIndex]
    if (card?.conceptId !== conceptId || card.visual.kind !== 'quantity' ||
        index !== state.currentCount || index >= card.visual.count!) return false
    this.publish({ ...state, currentCount: state.currentCount + 1 })
    return true
  }

  resetCount() {
    const state = this.snapshot
    if (state?.phase === 'LEARN' && state.status === 'IN_PROGRESS' && state.currentCount > 0) {
      this.publish({ ...state, currentCount: 0 })
    }
  }

  submitAnswer(questionId: string, optionId: string) {
    const state = this.snapshot
    if (state?.status !== 'IN_PROGRESS' || state.phase !== 'PRACTISE' || state.currentQuestionCorrect) return
    const question = state.questions[state.currentQuestionIndex]
    if (question.id !== questionId || !question.options.some(option => option.optionId === optionId)) return
    const correct = state.activity.evaluateAnswer(question, optionId)
    const attempts = state.attemptsOnCurrentQuestion + 1
    this.publish({
      ...state, currentSelectedOptionId: optionId, currentQuestionCorrect: correct, currentHintVisible: !correct,
      attemptsOnCurrentQuestion: attempts, score: state.score + Number(correct && attempts === 1),
    })
    return correct
  }

  async nextQuestion(questionId: string) {
    const state = this.snapshot
    if (state?.status !== 'IN_PROGRESS' || state.phase !== 'PRACTISE' || !state.currentQuestionCorrect ||
        state.questions[state.currentQuestionIndex].id !== questionId) return
    if (state.currentQuestionIndex + 1 < state.questions.length) {
      this.publish({
        ...state, currentQuestionIndex: state.currentQuestionIndex + 1, currentSelectedOptionId: undefined,
        currentQuestionCorrect: false, currentHintVisible: false, attemptsOnCurrentQuestion: 0,
      })
      return
    }
    const maxScore = state.questions.length
    await this.save(state, Object.freeze({
      attemptId: state.attemptId, studentId: state.student.studentId, activityId: state.activity.activityId,
      score: state.score, maxScore, pointsEarned: calculatePoints(state.score, maxScore),
      completionTime: new Date().toISOString(),
    }))
  }

  async retrySave() {
    const state = this.snapshot
    if (state?.status === 'COMPLETING' && state.saveFailed && state.result) await this.save(state, state.result)
  }

  private async save(state: LearningSession, result: ActivityResult) {
    this.publish({ ...state, result, status: 'COMPLETING', saveFailed: false })
    try {
      await this.dependencies.recordResult(result)
    } catch {
      this.publish({ ...state, result, status: 'COMPLETING', saveFailed: true })
      return
    }
    this.publish({ ...state, result, status: 'COMPLETED', saveFailed: false })
  }

  async tryAgain() {
    const state = this.snapshot
    if (state?.status === 'COMPLETED') await this.startActivity(state.student.studentId, state.activity.activityId)
  }

  exitActivity(confirmed = false) {
    const state = this.snapshot
    if (this.preparing || (state?.status === 'COMPLETING' && !state.saveFailed) ||
        (state && state.status !== 'COMPLETED' && !confirmed)) return false
    this.publish(null)
    return true
  }
}
