import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import type { StudentProfile } from '../shared/contracts'
import { AudioController } from './audio'
import { mediaUrl, prepareImage, retainedImages } from './media'
import { Art, Modal, Speaker } from './components'
import { defaultActivities, numberWords, type Card, type Visual } from './learning/content'
import { LearningManager } from './learning/session'
import { ProgressManager, projectCoins } from './progress/manager'
import { TeacherPortal } from './teacher'
import { calculatePoints } from './reward'
import './reference.css'
import './production.css'


const registry = defaultActivities()
const progress = new ProgressManager()
const audio = new AudioController()
const cssAsset = (path: string) => 'url("' + (retainedImages.get(path) ?? mediaUrl(path)) + '")'

const completionImages = ['hero/celebration.png', 'rewards/star.png', 'rewards/ribbon.svg', 'rewards/sparkles.svg',
  'backgrounds/world-background-cloudless.webp', 'backgrounds/cloud-01.png', 'backgrounds/cloud-02.png', 'backgrounds/cloud-03.png']
const rosterImages = ['icons/total-points.svg', ...Array.from({ length: 5 }, (_, i) => 'avatars/student-0' + (i + 1) + '.png')]
const decorations = ['blue', 'purple', 'yellow'].map(color => 'decorations/block-' + color + '.svg')
const activityImages = [...registry.list().map(activity => activity.cover), ...decorations]

const learning = new LearningManager({
  registry,
  calculatePoints,
  loadAudio: paths => audio.preload(paths),
  recordResult: result => progress.recordResult(result),
  activeStudent: async id => (await progress.refreshRoster()).find(profile => profile.studentId === id),
  loadAssets: async paths => { await Promise.all(paths.map(path => prepareImage(path))) },
})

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

const flatBlocks = [[4, 29, 20, -18], [9, 78, 13, 15], [17, 91, 25, -12],
  [86, 17, 18, 24], [94, 42, 12, -20], [91, 85, 26, 18], [6, 57, 10, 25]]
const clusters = [
  { x: 2, y: 78, blocks: [[0, 0, 62, -12, 'purple'], [39, 28, 43, 13, 'yellow'], [8, 48, 30, 8, 'blue']] },
  { x: 89, y: 18, blocks: [[0, 0, 54, 12, 'blue'], [30, 27, 45, -14, 'purple'], [-12, 37, 28, 18, 'yellow']] },
] as const

function Decorations({ clustered }: { clustered: boolean }) {
  return <div className="peripheral" aria-hidden="true">
    {flatBlocks.map(([x, y, size, angle]) => <div key={x} className="decor flat"
      style={{ left: x + '%', top: y + '%', width: size, height: size, transform: 'rotate(' + angle + 'deg)' }} />)}
    {clustered && clusters.map(({ x, y, blocks }) => <div key={x} className="decor cluster" style={{ left: x + '%', top: y + '%' }}>
      {blocks.map(([left, top, width, angle, color]) =>
        <img key={color} src={retainedImages.get('decorations/block-' + color + '.svg') ?? mediaUrl('decorations/block-' + color + '.svg')} alt=""
          style={{ left, top, width, transform: 'rotate(' + angle + 'deg)' }} />)}
    </div>)}
  </div>
}

function App() {
  const session = useSyncExternalStore(learning.subscribe, learning.getSnapshot)
  const [page, setPage] = useState(0)
  const [teacherUnlocked, setTeacherUnlocked] = useState(false)
  const [student, setStudent] = useState<StudentProfile>()
  const [view, setView] = useState<Awaited<ReturnType<typeof progress.view>>>()
  const [rosterState, setRosterState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [preparing, setPreparing] = useState(false)
  const [startError, setStartError] = useState('')
  const [lastActivity, setLastActivity] = useState('')
  const [modal, setModal] = useState<'exit' | 'audio'>()
  const [settings, setSettings] = useState(audio.settings)
  const pendingNavigation = useRef(0)
  const teacherLock = useRef<() => void>(() => {})
  const onLockReady = useCallback((lock: () => void) => { teacherLock.current = lock }, [])
  const focus = useRef<HTMLDivElement>(null)
  const rosterRequest = useRef(0)

  const shown = page === 3 && session?.status === 'COMPLETED' ? 4 : page
  const card = session?.phase === 'LEARN' ? session.cards[session.currentCardIndex] : undefined
  const question = session?.phase === 'PRACTISE' ? session.questions[session.currentQuestionIndex] : undefined
  const instruction = card?.audio ?? question?.instructionAudio
  const active = session?.student ?? student
  const sync = view?.records.find(record => record.result.attemptId === session?.result?.attemptId)

  useEffect(() => {
    let active = true
    let revision = 0
    const refresh = () => {
      const current = ++revision
      void progress.view().then(data => { if (active && current === revision) setView(data) }).catch(() => {})
    }
    progress.start(refresh)
    refresh()
    document.addEventListener('visibilitychange', audio.reset)
    return () => {
      active = false
      progress.stop()
      document.removeEventListener('visibilitychange', audio.reset)
      audio.reset()
    }
  }, [])

  useEffect(() => {
    audio.route(shown)
    focus.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [shown])

  useEffect(() => {
    const assets = shown === 0 ? rosterImages : shown === 1 ? activityImages : shown === 3 ? completionImages : []
    if (!assets.length) return
    const prepare = () => {
      void Promise.allSettled(assets.map(path => prepareImage(path, 'low')))
      if (shown === 3) void audio.preload(['audio/sfx/celebration-jingle.mp3'])
    }
    if (!window.requestIdleCallback) {
      const timer = window.setTimeout(prepare, 0)
      return () => window.clearTimeout(timer)
    }
    const idle = window.requestIdleCallback(prepare, { timeout: 450 })
    return () => window.cancelIdleCallback(idle)
  }, [shown])

  useEffect(() => {
    if (shown === 3 && session?.status === 'IN_PROGRESS' && instruction) audio.replay(instruction)
    if (shown === 4 && session?.result) audio.celebrate(session.attemptId)
  }, [shown, session?.status, instruction, session?.attemptId, card?.conceptId, question?.id])

  async function loadRoster() {
    const current = ++rosterRequest.current
    setRosterState('loading')
    try {
      await progress.refreshRoster()
      if (current === rosterRequest.current) setRosterState('ready')
      void progress.refreshSnapshot()
    } catch {
      if (current === rosterRequest.current) setRosterState('error')
    }
  }

  function navigate(next: number) {
    if (preparing) return
    if (page === 5) {
      teacherLock.current()
      setTeacherUnlocked(false)
    }
    if (session && !learning.exitActivity()) {
      if (session.status !== 'COMPLETING' || session.saveFailed) {
        pendingNavigation.current = next
        setModal('exit')
      }
      return
    }
    setStartError('')
    setPage(next)
    if (next === 1) void loadRoster()
  }

  function confirmExit() {
    if (!learning.exitActivity(true)) return
    setModal(undefined)
    setStartError('')
    setPage(pendingNavigation.current)
    if (pendingNavigation.current === 1) void loadRoster()
  }

  async function prepare(activityId: string, again = false) {
    if (preparing || !active) return
    setPreparing(true)
    audio.route(6)
    setStartError('')
    setLastActivity(activityId)
    try {
      if (again) await learning.tryAgain()
      else await learning.startActivity(active.studentId, activityId)
      setPage(3)
    } catch {
      setStartError('The activity could not load. Check your connection or choose a student again.')
    } finally {
      setPreparing(false)
      audio.route(learning.getSnapshot()?.status === 'COMPLETED' ? 4 : learning.getSnapshot() ? 3 : 2)
    }
  }

  function coins(id: string, label = 'Coins') {
    const projection = projectCoins(view?.records ?? [], view?.cache?.coinSnapshot, id)
    return <span className="coin-badge"><Art path="icons/total-points.svg" /><span>{projection.total === null
      ? <>Total unknown{projection.local > 0 && <small>{projection.local} coins earned on this device</small>}</>
      : <>{label}: <strong>{projection.total}</strong>{(view?.stale || !view?.cache?.profiles.some(profile => profile.studentId === id)) && <small>Last known total</small>}</>}</span></span>
  }
  const voiceMuted = !settings.soundEnabled || settings.voiceVolume === 0
  const saving = session?.status === 'COMPLETING' && !session.saveFailed
  const sky = [0, 1, 4].includes(shown)
  const roster = view?.cache?.profiles ?? []
  const cols = roster.length <= 5 ? Math.max(1, roster.length) : roster.length === 6 ? 3 : roster.length <= 8 ? 4 : 5

  return <main>
    <div className={'scene ' + (sky ? '' : shown === 5 && !teacherUnlocked ? 'lavender pin-screen' : 'lavender')} data-page={shown}
      style={sky ? { backgroundImage: cssAsset('backgrounds/world-background-cloudless.webp') } : undefined}>
      {sky && <div className="sky-clouds" aria-hidden="true">{Array.from({ length: shown === 4 ? 3 : 4 }, (_, i) =>
        <Art key={i} className={'cloud cloud-' + i} path={'backgrounds/cloud-0' + (i % 3 + 1) + '.png'} />)}</div>}
      {!sky && <Decorations clustered={shown === 2 || (shown === 5 && !teacherUnlocked)} />}
      <div className="ui">
        <header className="header">
          <button className="logo logo-home" onClick={() => navigate(0)} disabled={preparing || (session?.status === 'COMPLETING' && !session.saveFailed)} aria-label="CeriaLearn Home"><Art path="brand/logo.png" /></button>
          <div className="right">
            {shown === 0 && <button onClick={() => navigate(5)} aria-label="Teacher Portal"><span className="header-wide">Teacher Portal</span><span className="header-compact" aria-hidden="true">Teacher</span></button>}
            {[1, 2, 5].includes(shown) && <button disabled={preparing} onClick={() => navigate(0)}>Home</button>}
            {shown === 2 && <button disabled={preparing} onClick={() => navigate(1)} aria-label="Change Student"><span className="header-wide">Change Student</span><span className="header-compact" aria-hidden="true">Student</span></button>}
            {shown === 3 && <button disabled={saving} onClick={() => navigate(2)}><span aria-hidden="true">← </span>Back</button>}
            {shown === 5 && teacherUnlocked && <button onClick={() => teacherLock.current()}>Lock Portal</button>}
            {shown !== 5 && <>
              <button className="master-sound" aria-label={settings.soundEnabled ? 'Sound On' : 'Sound Off'} aria-pressed={settings.soundEnabled} onClick={() => {
                audio.change({ soundEnabled: !settings.soundEnabled })
                setSettings(audio.settings)
              }}><span aria-hidden="true">{settings.soundEnabled ? '🔊' : '🔇'} </span><span className="header-wide">{settings.soundEnabled ? 'Sound On' : 'Sound Off'}</span><span className="header-compact" aria-hidden="true">{settings.soundEnabled ? 'On' : 'Off'}</span></button>
              <button onClick={() => setModal('audio')} aria-label="Audio Settings"><span className="header-wide">Audio Settings</span><span className="header-compact" aria-hidden="true">Audio</span></button>
            </>}
          </div>
        </header>
        <div className="body" ref={focus} tabIndex={-1}>
          {shown === 0 && <div className="scene-composition">
            <section className="panel welcome"><h1 className="heading">Welcome to<br /><span className="purple">CeriaLearn!</span></h1>
              <p>Learn, play and grow together.</p>
              <button className="yellow" onClick={() => navigate(1)}><span aria-hidden="true">▶ </span>Start Learning</button>
            </section>
            <div className="hero-ground"><Art path="hero/welcome.png" className="hero" /></div>
          </div>}
          {shown === 1 && <section className="selection">
            <div className="panel"><h1>Who is learning today?</h1></div>
            {rosterState === 'loading' && <p role="status">Loading students…</p>}
            {rosterState === 'error' && <p role="alert">The student list is unavailable. <button onClick={loadRoster}>Retry</button></p>}
            {rosterState === 'ready' && <>
              {view?.rosterStale && view.cache && <p className="panel">Last known student list · {new Date(view.cache.fetchedAt).toLocaleString()}</p>}
              {roster.length === 0 ? <p>No active students. Ask your teacher to add one.</p> :
                <div className="students dynamic-students" style={{ '--cols': cols } as CSSProperties}>
                  {roster.map(profile => <button className="student" key={profile.studentId} onClick={() => { setStudent(profile); navigate(2) }}>
                    <Art path={profile.avatar} /><strong>{profile.displayName}</strong>{coins(profile.studentId)}
                  </button>)}
                </div>}
            </>}
          </section>}
          {shown === 2 && student && <section>
            <div className="activity-intro"><div className="activity-profile"><Art path={student.avatar} />
              <div><strong>{student.displayName}</strong><small>Ready to learn?</small></div></div>{coins(student.studentId, 'My Coins')}</div>
            <h1>Choose an Activity</h1>
            {preparing && <p className="center" role="status">Preparing activity…</p>}
            {startError && <p className="center" role="alert">{startError} <button onClick={() => prepare(lastActivity)}>Retry</button></p>}
            <div className="activities">{registry.list().map(activity => <article className="activity" key={activity.activityId}>
              <Art path={activity.cover} /><h2>{activity.title}</h2>
              <button className="primary" aria-label={'Play ' + activity.title} disabled={preparing} onClick={() => prepare(activity.activityId)}><span aria-hidden="true">▶ </span>Play</button>
            </article>)}</div>
          </section>}
          {shown === 3 && session && <section className={card?.visual.kind === 'quantity' ? 'lesson counting-lesson' : 'lesson'}>
            {session.status === 'COMPLETING' ? <>
              <h1>{session.saveFailed ? 'Could not save your activity' : 'Saving your activity…'}</h1>
              {session.saveFailed && <div className="actions"><button className="primary" onClick={() => void learning.retrySave()}>Retry Save</button>
                <button onClick={() => navigate(2)}>Exit</button></div>}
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
            </> : question && <>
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
            </>}
          </section>}
          {shown === 4 && session?.result && <div className="scene-composition">
            <div className="hero-ground celebration"><Art path="hero/celebration.png" className="hero" /></div>
            <section className="reward">
              <div className="reward-emblem">
                <Art path="rewards/sparkles.svg" className="spark left" /><Art path="rewards/star.png" className="star" />
                <div className="ribbon" style={{ backgroundImage: cssAsset('rewards/ribbon.svg') }}>
                  <svg className="ribbon-title" viewBox="0 0 320 112" aria-hidden="true" preserveAspectRatio="none">
                    <defs><path id="reward-title-curve" d="M55 68 Q160 38 265 68" /></defs>
                    <text fill="white" fontSize="34" fontWeight="900" textAnchor="middle"><textPath href="#reward-title-curve" startOffset="50%">Great job!</textPath></text>
                  </svg>
                  <h1 className="visually-hidden">Activity Complete</h1>
                </div>
                <span className="twinkle a" aria-hidden="true">✦</span><span className="twinkle b" aria-hidden="true">✦</span>
                <span className="twinkle c" aria-hidden="true">✧</span>
              </div>
              <div className="reward-summary">
                <div className="reward-coins"><div className="points">You earned {session.result.pointsEarned} Coins!</div>{coins(session.student.studentId, 'Total Coins')}</div>
                <div className="reward-status" role="status">{sync?.syncStatus === 'SYNCED' ? 'Synced' : sync?.retryBlocked ? 'Saved on this device · Sync needs attention' : 'Saved on this device · Waiting to sync'}</div>
                {startError && <p role="alert">{startError}</p>}
              </div>
              <div className="actions"><button className="primary" disabled={preparing} onClick={() => prepare(session.activity.activityId, true)}>{preparing ? 'Preparing…' : 'Try Again'}</button>
                <button disabled={preparing} onClick={() => navigate(2)}>Continue Learning</button>
                <button disabled={preparing} onClick={() => navigate(1)}>Change Student</button></div>
            </section>
          </div>}
          {shown === 5 && <TeacherPortal onLockReady={onLockReady} onUnlockedChange={setTeacherUnlocked} activityTitle={id => registry.get(id)?.title ?? id} />}
        </div>
        {modal === 'exit' && <Modal className="confirmation-dialog" title="Leave this activity?" close={() => setModal(undefined)}>
          <p>{session?.saveFailed ? 'This result could not be saved. Leaving will discard it.' : 'Your unfinished activity will not be saved.'}</p>
          <div className="actions"><button className="primary" onClick={() => setModal(undefined)}>Keep Learning</button><button onClick={confirmExit}>Leave Activity</button></div>
        </Modal>}
        {modal === 'audio' && <Modal className="audio-dialog" title="Audio Settings" close={() => setModal(undefined)}>
          <p>{settings.soundEnabled ? 'Sound enabled' : 'All channels muted'}</p>
          <label><input type="checkbox" checked={settings.bgmEnabled} onChange={event => {
            audio.change({ bgmEnabled: event.target.checked }); setSettings(audio.settings)
          }} /> Background music</label>
          {([['bgmVolume', 'Music'], ['voiceVolume', 'Learning voice'], ['sfxVolume', 'Sound effects']] as const).map(([field, label]) =>
            <label className="audio-range" key={field}>{label}<output>{settings[field]}%</output>
              <input aria-label={label} type="range" min="0" max="100" value={settings[field]} onChange={event => {
                audio.change({ [field]: Number(event.target.value) }); setSettings(audio.settings)
              }} /></label>)}
          <button className="primary" onClick={() => setModal(undefined)}>Done</button>
        </Modal>}
      </div>
    </div>
  </main>
}

createRoot(document.getElementById('root')!).render(<App />)
