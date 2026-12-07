import { Art, Speaker } from '../components'
import { mediaUrl, retainedImages } from '../media'
import { audio, learning } from '../app/services'
import { numberWords, type Card, type Question, type Visual } from './content'
import type { LearningSession } from './session'

function Illustration({ visual }: { visual: Visual }) {
  if (visual.kind === 'text') return <span className="visual">{visual.text}</span>
  if (visual.kind === 'swatch' || visual.kind === 'circle') {
    return <span className={'visual swatch ' + (visual.kind === 'circle' ? 'circle' : '')}
      style={{ backgroundColor: visual.color }} role="img" aria-label={visual.value} />
  }
  const path = visual.asset!
  const src = retainedImages.get(path) ?? mediaUrl(path)
  if (visual.kind === 'image') return <span className="visual"><img src={src} alt={visual.value} /></span>
  const object = path.split('/').at(-1)!.replace(/\.png$/, '')
  return <span className="visual quantity" role="img" aria-label={visual.count + ' ' + object + (visual.count === 1 ? '' : 's')}>
    {Array.from({ length: visual.count! }, (_, i) => <img key={i} src={src} alt="" />)}
  </span>
}

function GuidedConcept({ card, count, muted, replay, countBlock, reset }: {
  card: Card; count: number; muted: boolean; replay: () => void; countBlock: (index: number) => void; reset: () => void
}) {
  const speaker = <Speaker label="Listen to this word" muted={muted} play={replay} />
  if (card.visual.kind === 'quantity') {
    const total = card.visual.count!
    const complete = count === total
    return <>
      <div className="spoken"><h1 className="numbertitle">{total} — {card.label}</h1>{speaker}</div>
      <h2>Let’s count together!</h2>
      <div className={'live-counter' + (complete ? ' complete' : '')} role="status" aria-label={count + ' blocks counted out of ' + total}>
        <strong>{count}</strong><span>{count === 0 ? 'Ready to count' : numberWords[count]}</span>
      </div>
      <div className="countrow">{Array.from({ length: total }, (_, i) =>
        <button key={i} className={'countblock' + (i < count ? ' done' : i === count ? ' current' : '')}
          aria-label={'Count block ' + (i + 1)} disabled={i !== count} onClick={() => countBlock(i)}>
          <Art path={card.visual.asset!} /><strong className="count-label">{i < count ? i + 1 : '–'}</strong>
        </button>)}</div>
      <div className="countmessage">{complete ? (total === 1 ? 'There is 1 block!' : 'There are ' + total + ' blocks!')
        : count === 0 ? 'Tap the first block.' : numberWords[count] + '! Tap the next block.'}</div>
      <div className="countcontrols"><button disabled={count === 0} onClick={reset}>Count again</button></div>
      {complete && card.example?.asset && <div className="another-example">
        <strong>Here is another example.</strong>
        <div className="example-count">{Array.from({ length: total }, (_, i) =>
          <div key={i}><Art path={card.example!.asset!} /><span>{i + 1}</span></div>)}</div>
        <p>{total === 1 ? 'One apple too!' : 'There are ' + total + ' apples too!'}</p>
      </div>}
    </>
  }
  if (card.visual.kind === 'swatch') {
    return <>
      <div className="spoken"><h1>This is {card.visual.value}!</h1></div>
      <div className="teachpair">
        <div className="teachunit"><Illustration visual={card.visual} /><div className="spoken"><h2>{card.label}</h2>{speaker}</div></div>
        <div className="teachunit example"><h2>Here is an example.</h2>
          <div className="exampleobjects">{card.examples?.map(example => <Illustration key={example.value} visual={example} />)}</div>
          <p>These objects are {card.visual.value}.</p>
        </div>
      </div>
    </>
  }
  const article = /^[aeiou]/i.test(card.visual.value) ? 'an' : 'a'
  return <>
    <div className="spoken"><h1>This is {article} {card.visual.value}.</h1></div>
    <div className="wordteach"><Illustration visual={card.visual} /><div className="spoken"><h2>{card.label}</h2>{speaker}</div></div>
  </>
}

export function LearningScreen({ session, voiceMuted, exit }: {
  session: LearningSession; voiceMuted: boolean; exit: () => void
}) {
  const card = session.phase === 'LEARN' ? session.cards[session.currentCardIndex] : undefined
  const question = session.phase === 'PRACTISE' ? session.questions[session.currentQuestionIndex] : undefined
  return <section className={card?.visual.kind === 'quantity' ? 'lesson counting-lesson' : 'lesson'}>
            {session.status === 'COMPLETING' ? <>
              <h1>{session.saveFailed ? 'Could not save your activity' : 'Saving your activity…'}</h1>
              {session.saveFailed && <div className="actions"><button className="primary" onClick={() => void learning.retrySave()}>Retry Save</button>
                <button onClick={exit}>Exit</button></div>}
            </> : card ? <>
              <div>Learn · Card {session.currentCardIndex + 1} of {session.cards.length}</div>
              <GuidedConcept card={card} count={session.currentCount} muted={voiceMuted} replay={() => audio.replay(card.audio)}
                countBlock={index => { if (learning.countBlock(index, card.conceptId)) audio.playEffect('button-click') }}
                reset={() => learning.resetCount()} />
              <div className="lesson-actions">
                <button disabled={session.currentCardIndex === 0} onClick={() => learning.changeCard(-1)}><span aria-hidden="true">← </span>Previous</button>
                {session.currentCardIndex < session.cards.length - 1 && <>
                  <button onClick={() => learning.startPractice()}>{session.hasStartedPractice ? 'Resume Practice' : 'Skip to Practice'}</button>
                  <button className="primary" onClick={() => learning.changeCard(1)}>Next <span aria-hidden="true">→</span></button>
                </>}
                {session.currentCardIndex === session.cards.length - 1 &&
                  <button className="primary" onClick={() => learning.startPractice()}>{session.hasStartedPractice ? 'Resume Practice' : 'Start Practice'}</button>}
              </div>
            </> : question && <PracticePanel session={session} question={question} voiceMuted={voiceMuted} />}
  </section>
}

function PracticePanel({ session, question, voiceMuted }: {
  session: LearningSession; question: Question; voiceMuted: boolean
}) {
  return <>
              <div>Question {session.currentQuestionIndex + 1} of {session.questions.length}
                <div className="progress" aria-hidden="true">{session.questions.map((item, i) => <span key={item.id} className={i <= session.currentQuestionIndex ? 'filled' : ''} />)}</div>
              </div>
              <div className="spoken"><h1 className="prompt">{question.prompt}</h1>
                <Speaker label="Listen to this question" muted={voiceMuted} play={() => audio.replay(question.instructionAudio)} />
              </div>
              {question.stimulus.kind !== 'text' && <div className="stimulus"><Illustration visual={question.stimulus} /></div>}
              <div className="options">{question.options.map(option => {
                const selected = option.optionId === session.currentSelectedOptionId
                return <button className={'option ' + (selected ? session.currentQuestionCorrect ? 'correct' : 'retry' : '')}
                  key={option.optionId} aria-label={option.value} aria-pressed={selected} disabled={session.currentQuestionCorrect}
                  onClick={() => {
                    const correct = learning.submitAnswer(question.id, option.optionId)
                    if (correct !== undefined) audio.feedback(correct)
                  }}><Illustration visual={option} />
                  {selected && <span className="option-status">{session.currentQuestionCorrect ? '✓ Correct' : '↻ Try again'}</span>}
                </button>
              })}</div>
              <div className={'feedback ' + (session.currentQuestionCorrect ? 'good' : '')} role="status">
                {session.currentQuestionCorrect ? '✓ Well done!' : session.currentHintVisible ? <div className="hint-content">
                  <strong>Let’s try again!</strong>
                  <div className="hint-example"><Illustration visual={question.hint.visual} />
                    {question.type === 'NR-T01' && <span>= {question.hint.visual.count}</span>}
                  </div>
                  <span>{question.type === 'NR-T01'
                    ? numberWords[question.hint.visual.count!] + (question.hint.visual.count === 1 ? ' block.' : ' blocks.') + ' Find the number ' + question.hint.visual.count + '.'
                    : 'Look for ' + question.hint.label + '.'}</span>
                </div> : 'Choose one answer.'}
              </div>
              <div className="lesson-actions"><button onClick={() => learning.reviewLearning()}>Back to Learn</button>
                <button disabled={!session.currentQuestionCorrect} className="primary" onClick={() => void learning.nextQuestion(question.id)}>
                  {session.currentQuestionIndex + 1 === session.questions.length ? 'Finish' : <>Next <span aria-hidden="true">→</span></>}
                </button></div>
            </>
}
