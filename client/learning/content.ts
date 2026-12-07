import bank from '../../shared/question-bank.json' with { type: 'json' }

export interface Visual {
  kind: 'text' | 'swatch' | 'circle' | 'image' | 'quantity'
  value: string
  text?: string
  color?: string
  asset?: string
  count?: number
}

export interface Card {
  conceptId: string
  label: string
  audio: string
  visual: Visual
  example?: Visual
  examples?: readonly Visual[]
}

export interface Question {
  id: string
  type: string
  prompt: string
  stimulus: Visual
  options: readonly (Visual & { optionId: string })[]
  correctOptionId: string
  hint: { visual: Visual; label: string; audio: string }
  instructionAudio: string
  conceptIds: readonly string[]
}

export const numberWords = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five']

function capitalise(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function visual(input: { kind: string; value: string; text?: string; color?: string; asset?: string; count?: number }): Visual {
  const { kind, value, text, color, asset, count } = input
  if (kind === 'text' && text) return { kind, value, text }
  if ((kind === 'swatch' || kind === 'circle') && color && /^#[a-f0-9]{6}$/i.test(color)) return { kind, value, color }
  if (kind === 'image' && asset) return { kind, value, asset }
  if (kind === 'quantity' && asset && Number.isInteger(count) && count! >= 1 && count! <= 5) return { kind, value, asset, count }
  throw new Error('Invalid learning visual: ' + value)
}

const cards = new Map<string, Card>()
const colourQuestions = bank.filter(item => item.type === 'CR-T01')
const colourObjects: Record<string, string[]> = {
  red: ['block', 'car'], blue: ['block', 'car'], yellow: ['block', 'ball'],
  green: ['block', 'ball'], orange: ['block', 'cup'],
}
for (const item of colourQuestions) {
  const value = item.correctValue
  const conceptId = 'colour:' + value
  cards.set(conceptId, {
    conceptId, label: item.hint.label, audio: item.hint.audio, visual: visual(item.hint.visual),
    examples: Object.freeze(colourObjects[value].map(object => Object.freeze({
      kind: 'image' as const, value: value + ' ' + object, asset: 'learning/variants/' + object + '-' + value + '.png',
    }))),
  })
}
for (let n = 1; n <= 5; n++) {
  const value = String(n)
  const conceptId = 'number:' + value
  cards.set(conceptId, {
    conceptId, label: numberWords[n], audio: 'audio/vocabulary/' + numberWords[n].toLowerCase() + '.mp3',
    visual: { kind: 'quantity', value, count: n, asset: 'learning/objects/block.png' },
    example: { kind: 'quantity', value, count: n, asset: 'learning/objects/apple.png' },
  })
}
for (const value of ['cat', 'dog', 'bird', 'apple', 'banana', 'orange', 'ball', 'car', 'book']) {
  const conceptId = 'picture:' + value
  cards.set(conceptId, {
    conceptId, label: capitalise(value), audio: 'audio/vocabulary/' + value + '.mp3',
    visual: { kind: 'image', value, asset: 'learning/objects/' + (value === 'orange' ? 'orange-fruit' : value) + '.png' },
  })
}

const seenIds = new Set<string>()
const questions: Question[] = bank.map(item => {
  const options = item.options.map((option, i) => Object.freeze({ ...visual(option), optionId: item.id + '-' + i }))
  const answers = options.filter(option => option.value === item.correctValue)
  if (!item.id.startsWith(item.type + '-') || seenIds.has(item.id) || options.length !== 3 ||
      new Set(options.map(option => option.value)).size !== 3 || answers.length !== 1 ||
      item.conceptIds.some(id => !cards.has(id))) {
    throw new Error('Invalid question: ' + item.id)
  }
  seenIds.add(item.id)
  return Object.freeze({
    id: item.id, type: item.type, prompt: item.prompt, stimulus: Object.freeze(visual(item.stimulus)),
    options: Object.freeze(options), correctOptionId: answers[0].optionId, conceptIds: Object.freeze(item.conceptIds),
    hint: Object.freeze({ ...item.hint, visual: Object.freeze(visual(item.hint.visual)) }),
    instructionAudio: item.instructionAudio,
  })
})

function shuffle<T>(source: readonly T[], random: () => number): T[] {
  const values = [...source]
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values
}

export abstract class Activity {
  abstract readonly activityId: string
  abstract readonly title: string
  abstract readonly cover: string
  abstract readonly questionBank: readonly Question[]
  abstract getQuestions(): readonly Question[]

  getLearningCards(selected: readonly Question[]): readonly Card[] {
    const ids = [...new Set(selected.flatMap(question => question.conceptIds))]
    if (ids.every(id => id.startsWith('number:'))) ids.sort()
    return Object.freeze(ids.map(id => {
      const card = cards.get(id)
      if (!card) throw new Error('Unknown learning concept: ' + id)
      return Object.freeze({
        ...card, visual: Object.freeze(card.visual), example: card.example && Object.freeze(card.example),
      })
    }))
  }

  evaluateAnswer(question: Question, optionId: string) {
    return optionId === question.correctOptionId
  }
}

class BankActivity extends Activity {
  readonly questionBank: readonly Question[]
  readonly cover: string
  private readonly groups: readonly Question[][]

  constructor(readonly activityId: string, readonly title: string, prefix: string, private readonly random: () => number) {
    super()
    this.cover = 'covers/' + activityId + '.webp'
    this.groups = ['T01', 'T02', 'T03'].map(type => questions.filter(question => question.type === prefix + '-' + type))
    if (this.groups.some(group => group.length !== 5)) throw new Error('Invalid bank for ' + title)
    this.questionBank = Object.freeze(this.groups.flat())
  }

  getQuestions() {
    return Object.freeze(this.groups.flatMap((group, i) => shuffle(group, this.random).slice(0, i === 2 ? 1 : 2))
      .map(question => Object.freeze({ ...question, options: Object.freeze(shuffle(question.options, this.random)) })))
  }
}

class ColourRecognition extends BankActivity {
  constructor(random: () => number) { super('colour', 'Colour Recognition', 'CR', random) }
}

class NumberRecognition extends BankActivity {
  constructor(random: () => number) { super('number', 'Number Recognition', 'NR', random) }
}

class PictureMatching extends BankActivity {
  constructor(random: () => number) { super('picture', 'Picture Matching', 'PM', random) }
}

class ShapeRecognition extends Activity {
  readonly activityId = 'shape'
  readonly title = 'Shape Recognition'
  readonly cover = 'covers/number.webp'
  private readonly labels = ['Circle', 'Square', 'Triangle', 'Rectangle', 'Oval']
  private readonly symbols = ['○', '□', '△', '▭', '⬭']
  readonly questionBank: readonly Question[] = this.labels.map((label, index) => ({
    id: 'shape-' + index,
    type: 'shape-name',
    prompt: 'Find the ' + label.toLowerCase(),
    stimulus: { kind: 'text', value: label, text: label },
    options: [0, 1, 2].map(offset => {
      const option = (index + offset) % this.labels.length
      return { kind: 'text', value: this.labels[option], text: this.symbols[option], optionId: 'shape-option-' + option }
    }),
    correctOptionId: 'shape-option-' + index,
    hint: { visual: { kind: 'text', value: label, text: this.symbols[index] }, label, audio: '' },
    instructionAudio: '',
    conceptIds: ['shape:' + index],
  }))

  getQuestions() { return this.questionBank }

  override getLearningCards(): readonly Card[] {
    return this.labels.map((label, index) => ({
      conceptId: 'shape:' + index, label, audio: '', visual: { kind: 'text', value: label, text: this.symbols[index] },
    }))
  }
}

export class ActivityRegistry {
  constructor(private readonly activities: readonly Activity[]) {}

  list() { return this.activities }

  get(id: string) { return this.activities.find(activity => activity.activityId === id) }
}

export function defaultActivities(random = Math.random) {
  return new ActivityRegistry([
    new ColourRecognition(random),
    new NumberRecognition(random),
    new PictureMatching(random),
    new ShapeRecognition(),
  ])
}
