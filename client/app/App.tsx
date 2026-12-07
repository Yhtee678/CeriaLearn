import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { StudentProfile } from '../../shared/contracts'
import { Art, Modal } from '../components'
import { prepareImage } from '../media'
import { projectCoins } from '../progress/coins'
import { LearningScreen } from '../learning/LearningScreen'
import { TeacherPortal } from '../teacher/TeacherPortal'
import { AppHeader, Decorations } from './SceneChrome'
import { ActivitySelection, Completion, StudentSelection, Welcome } from './LearnerScreens'
import { activityImages, audio, completionImages, cssAsset, learning, progress, registry, rosterImages } from './services'
import { screenIds, type Screen } from './screens'

export function App() {
  const session = useSyncExternalStore(learning.subscribe, learning.getSnapshot)
  const [page, setPage] = useState<Screen>('welcome')
  const [teacherUnlocked, setTeacherUnlocked] = useState(false)
  const [student, setStudent] = useState<StudentProfile>()
  const [view, setView] = useState<Awaited<ReturnType<typeof progress.view>>>()
  const [rosterState, setRosterState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [preparing, setPreparing] = useState(false)
  const [startError, setStartError] = useState('')
  const [lastActivity, setLastActivity] = useState('')
  const [modal, setModal] = useState<'exit' | 'audio'>()
  const [settings, setSettings] = useState(audio.settings)
  const pendingNavigation = useRef<Screen>('welcome')
  const teacherLock = useRef<() => void>(() => {})
  const onLockReady = useCallback((lock: () => void) => { teacherLock.current = lock }, [])
  const focus = useRef<HTMLDivElement>(null)
  const rosterRequest = useRef(0)

  const shown = page === 'learning' && session?.status === 'COMPLETED' ? 'completion' : page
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
    const assets = shown === 'welcome' ? rosterImages : shown === 'students' ? activityImages : shown === 'learning' ? completionImages : []
    if (!assets.length) return
    const prepare = () => {
      void Promise.allSettled(assets.map(path => prepareImage(path, 'low')))
      if (shown === 'learning') void audio.preload(['audio/sfx/celebration-jingle.mp3'])
    }
    if (!window.requestIdleCallback) {
      const timer = window.setTimeout(prepare, 0)
      return () => window.clearTimeout(timer)
    }
    const idle = window.requestIdleCallback(prepare, { timeout: 450 })
    return () => window.cancelIdleCallback(idle)
  }, [shown])

  useEffect(() => {
    if (shown === 'learning' && session?.status === 'IN_PROGRESS' && instruction) audio.replay(instruction)
    if (shown === 'completion' && session?.result) audio.celebrate(session.attemptId)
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

  function navigate(next: Screen) {
    if (preparing) return
    if (page === 'teacher') {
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
    if (next === 'students') void loadRoster()
  }

  function confirmExit() {
    if (!learning.exitActivity(true)) return
    setModal(undefined)
    setStartError('')
    setPage(pendingNavigation.current)
    if (pendingNavigation.current === 'students') void loadRoster()
  }

  async function prepare(activityId: string, again = false) {
    if (preparing || !active) return
    setPreparing(true)
    audio.route('preparing')
    setStartError('')
    setLastActivity(activityId)
    try {
      if (again) await learning.tryAgain()
      else await learning.startActivity(active.studentId, activityId)
      setPage('learning')
    } catch {
      setStartError('The activity could not load. Check your connection or choose a student again.')
    } finally {
      setPreparing(false)
      audio.route(learning.getSnapshot()?.status === 'COMPLETED' ? 'completion' : learning.getSnapshot() ? 'learning' : 'activities')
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
  const sky = (['welcome', 'students', 'completion'] as Screen[]).includes(shown)
  const roster = view?.cache?.profiles ?? []

  return <main>
    <div className={'scene ' + (sky ? '' : shown === 'teacher' && !teacherUnlocked ? 'lavender pin-screen' : 'lavender')} data-page={screenIds[shown]}
      style={sky ? { backgroundImage: cssAsset('backgrounds/world-background-cloudless.webp') } : undefined}>
      {sky && <div className="sky-clouds" aria-hidden="true">{Array.from({ length: shown === 'completion' ? 3 : 4 }, (_, i) =>
        <Art key={i} className={'cloud cloud-' + i} path={'backgrounds/cloud-0' + (i % 3 + 1) + '.png'} />)}</div>}
      {!sky && <Decorations clustered={shown === 'activities' || (shown === 'teacher' && !teacherUnlocked)} />}
      <div className="ui">
        <AppHeader shown={shown} preparing={preparing} saving={saving} teacherUnlocked={teacherUnlocked}
          navigate={navigate} lock={() => teacherLock.current()} soundEnabled={settings.soundEnabled}
          toggleSound={() => { audio.change({ soundEnabled: !settings.soundEnabled }); setSettings(audio.settings) }}
          openAudio={() => setModal('audio')} />
        <div className="body" ref={focus} tabIndex={-1}>
          {shown === 'welcome' && <Welcome start={() => navigate('students')} />}
          {shown === 'students' && <StudentSelection roster={roster} rosterState={rosterState}
            cachedAt={view?.rosterStale ? view.cache?.fetchedAt : undefined}
            choose={profile => { setStudent(profile); navigate('activities') }} retry={loadRoster} coins={coins} />}
          {shown === 'activities' && student && <ActivitySelection student={student} activities={registry.list()}
            preparing={preparing} startError={startError} retry={() => prepare(lastActivity)} start={prepare} coins={coins} />}
          {shown === 'learning' && session && <LearningScreen session={session} voiceMuted={voiceMuted} exit={() => navigate('activities')} />}
          {shown === 'completion' && session?.result && <Completion result={session.result}
            sync={sync} startError={startError} preparing={preparing} again={() => prepare(session.activity.activityId, true)}
            continueLearning={() => navigate('activities')} changeStudent={() => navigate('students')} coins={coins} />}
          {shown === 'teacher' && <TeacherPortal onLockReady={onLockReady} onUnlockedChange={setTeacherUnlocked} activityTitle={id => registry.get(id)?.title ?? id} />}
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
