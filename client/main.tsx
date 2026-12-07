import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import type { StudentProfile } from '../shared/contracts'
import { AudioController, mediaUrl, retainedImages } from './audio'
import { Art, Modal } from './components'
import { defaultActivities, numberWords, type Visual } from './learning/content'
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

const learning = new LearningManager({
  registry,
  calculatePoints,
  loadAudio: paths => audio.preload(paths),
  recordResult: result => progress.recordResult(result),
  activeStudent: async id => (await progress.refreshRoster()).find(profile => profile.studentId === id),
  loadAssets: async paths => {
    await Promise.all([...new Set([...paths, 'hero/celebration.png', 'rewards/star.png', 'rewards/ribbon.svg',
      'backgrounds/world-background-cloudless.webp', 'backgrounds/cloud-01.png', 'backgrounds/cloud-02.png', 'backgrounds/cloud-03.png'])].map(async path => {
      if (retainedImages.has(path)) return
      const response = await fetch(mediaUrl(path), { signal: AbortSignal.timeout(5000) })
      if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/')) throw new Error('Learning image unavailable')
      const url = URL.createObjectURL(await response.blob())
      try {
        const image = new Image()
        image.src = url
        await image.decode()
        if (retainedImages.has(path)) URL.revokeObjectURL(url)
        else retainedImages.set(path, url)
      } catch (error) {
        URL.revokeObjectURL(url)
        throw error
      }
    }))
  },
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

function App() {
  const session = useSyncExternalStore(learning.subscribe, learning.getSnapshot)
  const [page, setPage] = useState(0)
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
    focus.current?.focus()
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
    if (page === 5) teacherLock.current()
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

  function coins(id: string) {
    const projection = projectCoins(view?.records ?? [], view?.cache?.coinSnapshot, id)
    return <span className="coin-badge">{projection.total === null
      ? <>Total unknown{projection.local > 0 && <small>{projection.local} coins earned on this device</small>}</>
      : <>{projection.total} coins{(view?.stale || !view?.cache?.profiles.some(profile => profile.studentId === id)) && <small>Last known total</small>}</>}</span>
  }

  function identity(profile: StudentProfile) {
    return <div className="student-identity"><Art path={profile.avatar} /><strong>{profile.displayName}</strong>{coins(profile.studentId)}</div>
  }

  const sky = [0, 1, 4].includes(shown)
  const roster = view?.cache?.profiles ?? []
  const cols = roster.length <= 5 ? Math.max(1, roster.length) : roster.length === 6 ? 3 : roster.length <= 8 ? 4 : 5

  return <main>
    <div className={'scene ' + (sky ? '' : 'lavender')} data-page={shown}
      style={sky ? { backgroundImage: cssAsset('backgrounds/world-background-cloudless.webp') } : undefined}>
      {sky && <div className="sky-clouds" aria-hidden="true">{Array.from({ length: shown === 4 ? 3 : 4 }, (_, i) =>
        <Art key={i} className={'cloud cloud-' + i} path={'backgrounds/cloud-0' + (i % 3 + 1) + '.png'} />)}</div>}
      {!sky && <div className="peripheral" aria-hidden="true">{['blue', 'purple', 'yellow'].map(color =>
        <Art key={color} path={'decorations/block-' + color + '.svg'} />)}</div>}
      <div className="ui">
        <header className="header">
          <button className="logo logo-home" onClick={() => navigate(0)} disabled={preparing || (session?.status === 'COMPLETING' && !session.saveFailed)} aria-label="CeriaLearn Home"><Art path="brand/logo.png" /></button>
          {shown !== 5 && <div className="right">
            {shown === 0 && <button onClick={() => navigate(5)}>Teacher Portal</button>}
            <button aria-pressed={settings.soundEnabled} onClick={() => {
              audio.change({ soundEnabled: !settings.soundEnabled })
              setSettings(audio.settings)
            }}>{settings.soundEnabled ? 'Sound On' : 'Sound Off'}</button>
            <button onClick={() => setModal('audio')}>Sound Settings</button>
          </div>}
        </header>
        <div className="body" ref={focus} tabIndex={-1}>
          {shown === 0 && <>
            <section className="panel welcome"><h1 className="heading">Welcome to<br /><span className="purple">CeriaLearn!</span></h1>
              <p>Learn, play and grow together.</p>
              <button className="yellow" onClick={() => navigate(1)}>Start Learning</button>
            </section>
            <div className="hero-ground"><Art path="hero/welcome.png" className="hero" /></div>
          </>}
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
            <button onClick={() => navigate(0)}>Home</button>
          </section>}
          {shown === 2 && student && <section>
            {identity(student)}<h1>Choose an activity</h1>
            {preparing && <p className="center" role="status">Preparing activity…</p>}
            {startError && <p className="center" role="alert">{startError} <button onClick={() => prepare(lastActivity)}>Retry</button></p>}
            <div className="activities">{registry.list().map(activity => <article className="activity" key={activity.activityId}>
              <Art path={activity.cover} /><h2>{activity.title}</h2>
              <button className="primary" aria-label={'Play ' + activity.title} disabled={preparing} onClick={() => prepare(activity.activityId)}>Play</button>
            </article>)}</div>
            <div className="actions"><button disabled={preparing} onClick={() => navigate(0)}>Home</button>
              <button disabled={preparing} onClick={() => navigate(1)}>Change Student</button></div>
          </section>}
          {shown === 3 && session && <section className="lesson">
            {identity(session.student)}
            {session.status === 'COMPLETING' ? <>
              <h1>{session.saveFailed ? 'Could not save your activity' : 'Saving your activity…'}</h1>
              {session.saveFailed && <div className="actions"><button className="primary" onClick={() => void learning.retrySave()}>Retry Save</button>
                <button onClick={() => navigate(2)}>Exit</button></div>}
            </> : card ? <>
              <div>Card {session.currentCardIndex + 1} of {session.cards.length}</div>
              <h1 className="prompt">{card.visual.kind === 'quantity' ? card.visual.count + ' · ' + card.label : card.label}</h1>
              <button className="replay" disabled={!settings.soundEnabled || settings.voiceVolume === 0} onClick={() => audio.replay(card.audio)}>Listen</button>
              {card.visual.kind === 'quantity' ? <>
                <div role="status" aria-live="polite">{session.currentCount} · {numberWords[session.currentCount]}</div>
                <div className="count-blocks">{Array.from({ length: card.visual.count! }, (_, i) =>
                  <button key={i} aria-label={'Count block ' + (i + 1)} disabled={i !== session.currentCount}
                    onClick={() => { if (learning.countBlock(i, card.conceptId)) audio.playEffect('button-click') }}>
                    <img src={retainedImages.get(card.visual.asset!) ?? mediaUrl(card.visual.asset!)} alt="" />
                    {i < session.currentCount && <span>{i + 1}</span>}
                  </button>)}</div>
                {session.currentCount === card.visual.count && card.example && <Illustration visual={card.example} />}
                <button disabled={session.currentCount === 0} onClick={() => learning.resetCount()}>Count Again</button>
              </> : <div className="learnvisual"><Illustration visual={card.visual} />
                {card.example && <Illustration visual={card.example} />}</div>}
              <div className="lesson-actions">
                <button onClick={() => navigate(2)}>Exit</button>
                <button disabled={session.currentCardIndex === 0} onClick={() => learning.changeCard(-1)}>Previous</button>
                {session.currentCardIndex < session.cards.length - 1 && <button onClick={() => learning.changeCard(1)}>Next</button>}
                <button className="primary" onClick={() => learning.startPractice()}>{session.hasStartedPractice ? 'Resume Practice' :
                  session.currentCardIndex === session.cards.length - 1 ? 'Start Practice' : 'Skip to Practice'}</button>
              </div>
            </> : question && <>
              <div>Question {session.currentQuestionIndex + 1} of {session.questions.length}</div>
              <div className="progress" aria-hidden="true">{session.questions.map((item, i) => <span key={item.id} className={i <= session.currentQuestionIndex ? 'filled' : ''} />)}</div>
              <h1 className="prompt">{question.prompt}</h1>
              <button className="replay" disabled={!settings.soundEnabled || settings.voiceVolume === 0} onClick={() => audio.replay(question.instructionAudio)}>Listen</button>
              <div className="stimulus"><Illustration visual={question.stimulus} /></div>
              <div className="options">{question.options.map(option => {
                const selected = option.optionId === session.currentSelectedOptionId
                return <button className={'option ' + (selected ? session.currentQuestionCorrect ? 'correct' : 'retry' : '')}
                  key={option.optionId} aria-pressed={selected} disabled={session.currentQuestionCorrect}
                  onClick={() => {
                    const correct = learning.submitAnswer(question.id, option.optionId)
                    if (correct !== undefined) audio.feedback(correct)
                  }}><Illustration visual={option} /></button>
              })}</div>
              <div className={'feedback ' + (session.currentQuestionCorrect ? 'good' : '')} role="status">
                {session.currentQuestionCorrect ? 'Correct! Well done.' : session.currentHintVisible ? <>
                  <span>Try again. Look for {question.hint.label}.</span><Illustration visual={question.hint.visual} />
                </> : 'Choose an answer.'}
              </div>
              <div className="lesson-actions"><button onClick={() => navigate(2)}>Exit</button>
                <button onClick={() => learning.reviewLearning()}>Review Learning</button>
                <button disabled={!session.currentQuestionCorrect} className="primary" onClick={() => void learning.nextQuestion(question.id)}>
                  {session.currentQuestionIndex + 1 === session.questions.length ? 'Finish' : 'Next'}
                </button></div>
            </>}
          </section>}
          {shown === 4 && session?.result && <>
            <div className="hero-ground celebration"><Art path="hero/celebration.png" className="hero" /></div>
            <section className="reward">
              <div className="reward-emblem"><Art path="rewards/star.png" className="star" />
                <div className="ribbon" style={{ backgroundImage: cssAsset('rewards/ribbon.svg') }}>Well Done!</div>
                <span className="spark left" aria-hidden="true">✦</span><span className="spark right" aria-hidden="true">✦</span></div>
              <div className="reward-summary panel"><h1>Activity Complete</h1>
                <div className="points">+{session.result.pointsEarned} coins</div>{coins(session.student.studentId)}
                <p className="reward-status" role="status">{sync?.syncStatus === 'SYNCED' ? 'Synced' : sync?.retryBlocked ? 'Saved on this device · Sync needs attention' : 'Saved on this device · Waiting to sync'}</p>
                {startError && <p role="alert">{startError}</p>}
              </div>
              <div className="actions"><button className="yellow" disabled={preparing} onClick={() => prepare(session.activity.activityId, true)}>{preparing ? 'Preparing…' : 'Try Again'}</button>
                <button disabled={preparing} onClick={() => navigate(2)}>Activities</button>
                <button disabled={preparing} onClick={() => navigate(0)}>Home</button></div>
            </section>
          </>}
          {shown === 5 && <TeacherPortal onLockReady={onLockReady} activityTitle={id => registry.get(id)?.title ?? id} />}
        </div>
        {modal === 'exit' && <Modal title="Leave this activity?" close={() => setModal(undefined)}>
          <p>{session?.saveFailed ? 'This result could not be saved. Leaving will discard it.' : 'Unfinished work will be discarded.'}</p>
          <div className="actions"><button onClick={() => setModal(undefined)}>Keep Learning</button><button onClick={confirmExit}>Leave Activity</button></div>
        </Modal>}
        {modal === 'audio' && <Modal title="Sound Settings" close={() => setModal(undefined)}>
          <label><input type="checkbox" checked={settings.bgmEnabled} onChange={event => {
            audio.change({ bgmEnabled: event.target.checked }); setSettings(audio.settings)
          }} /> Background music</label>
          {([['bgmVolume', 'Music'], ['voiceVolume', 'Voice'], ['sfxVolume', 'Sound effects']] as const).map(([field, label]) =>
            <label className="volume-control" key={field}>{label} · {settings[field]}%
              <input type="range" min="0" max="100" value={settings[field]} onChange={event => {
                audio.change({ [field]: Number(event.target.value) }); setSettings(audio.settings)
              }} /></label>)}
          <button onClick={() => setModal(undefined)}>Done</button>
        </Modal>}
      </div>
    </div>
  </main>
}

createRoot(document.getElementById('root')!).render(<App />)
