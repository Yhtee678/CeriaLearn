import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { ActivityResult, ManagedStudentProfile } from '../../shared/contracts'
import { Art, Modal } from '../components'
import { ReportsPanel } from './ReportsPanel'
import { TeacherError, api, post } from './teacherApi'

type Session = { csrfToken: string; expiresAt: number }
type Filter = 'active' | 'archived'
type Action = { kind: 'add' } | { kind: 'edit' | 'archive' | 'restore'; profile: ManagedStudentProfile }
const pendingKey = 'cerialearn.logout-pending'

function logoutPending(value?: boolean) {
  try {
    if (value !== undefined) localStorage.setItem(pendingKey, value ? 'yes' : 'no')
    return localStorage.getItem(pendingKey) === 'yes'
  } catch { return !!value }
}

async function revoke() {
  if (!navigator.onLine) return
  try {
    const current = await api<Session>('/teacher/auth/session')
    await post('/teacher/auth/logout', {}, current.csrfToken)
    logoutPending(false)
  } catch (error) {
    if (error instanceof TeacherError && error.status === 401) logoutPending(false)
  }
}

export function TeacherPortal({ onLockReady, onUnlockedChange, activityTitle }: {
  onLockReady: (lock: () => void) => void
  onUnlockedChange: (unlocked: boolean) => void
  activityTitle: (id: string) => string
}) {
  const [session, setSession] = useState<Session>()
  const [checking, setChecking] = useState(true)
  const [pin, setPin] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<'students' | 'reports'>('reports')
  const [filter, setFilter] = useState<Filter>('active')
  const [profiles, setProfiles] = useState<ManagedStudentProfile[]>()
  const [reportId, setReportId] = useState('')
  const [history, setHistory] = useState<ActivityResult[]>()
  const [action, setAction] = useState<Action>()
  const [formError, setFormError] = useState('')
  const [generation, setGeneration] = useState(0)
  const guard = useRef(0)
  const submitLock = useRef(false)

  const redact = useCallback(() => {
    guard.current++
    setSession(undefined)
    setProfiles(undefined)
    setHistory(undefined)
    setReportId('')
    setAction(undefined)
    setPin('')
    setError('')
    setBusy(false)
    setVisible(false)
  }, [])

  const lock = useCallback(() => {
    redact()
    logoutPending(true)
    setChecking(true)
    void revoke().finally(() => setChecking(false))
  }, [redact])

  useEffect(() => { onLockReady(lock) }, [lock, onLockReady])

  useEffect(() => {
    const check = async () => {
      redact()
      const version = guard.current
      setChecking(true)
      try {
        if (logoutPending()) await revoke()
        else if (navigator.onLine) {
          const current = await api<Session>('/teacher/auth/session')
          if (version === guard.current) setSession(current)
        }
      } catch (cause) {
        if (version === guard.current && !(cause instanceof TeacherError && cause.status === 401)) {
          setError('Teacher service is unavailable.')
        }
      } finally {
        if (version === guard.current) setChecking(false)
      }
    }
    const reconnect = () => {
      if (!logoutPending()) return
      setChecking(true)
      void revoke().finally(() => setChecking(false))
    }
    const restore = (event: PageTransitionEvent) => { if (event.persisted) void check() }
    const hide = (event: PageTransitionEvent) => { if (event.persisted) redact() }
    void check()
    window.addEventListener('offline', lock)
    window.addEventListener('online', reconnect)
    window.addEventListener('pageshow', restore)
    window.addEventListener('pagehide', hide)
    return () => {
      guard.current++
      window.removeEventListener('offline', lock)
      window.removeEventListener('online', reconnect)
      window.removeEventListener('pageshow', restore)
      window.removeEventListener('pagehide', hide)
    }
  }, [lock, redact])

  useEffect(() => {
    if (!session) return
    const timer = setTimeout(() => {
      redact()
      setError('Your teacher session expired.')
    }, Math.max(0, session.expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [session, redact])

  const recover = useCallback((cause: unknown, fallback: string) => {
    if (cause instanceof TeacherError && cause.status === 401) {
      redact()
      setError('Sign in again to continue.')
    } else {
      setError(cause instanceof TeacherError ? cause.message : fallback)
    }
  }, [redact])

  const token = session?.csrfToken
  const unlocked = !!token && !checking && navigator.onLine && !logoutPending()
  useEffect(() => { onUnlockedChange(unlocked) }, [onUnlockedChange, unlocked])
  useEffect(() => {
    if (!token) return
    let current = true
    const version = guard.current
    setProfiles(undefined)
    const status = tab === 'reports' ? 'all' : filter
    void api<ManagedStudentProfile[]>('/teacher/students?status=' + status, undefined, true).then(async items => {
      if (!current || version !== guard.current) return
      setProfiles(items)
      const updated = await api<Session>('/teacher/auth/session')
      if (current && version === guard.current) setSession(updated)
    }).catch(cause => {
      if (current && version === guard.current) recover(cause, 'Student list unavailable.')
    })
    return () => { current = false }
  }, [token, filter, tab, generation, recover])

  useEffect(() => {
    setHistory(undefined)
    if (!token || !reportId || tab !== 'reports') return
    let current = true
    const version = guard.current
    void api<ActivityResult[]>('/progress?studentId=' + encodeURIComponent(reportId), undefined, true).then(async items => {
      if (!current || version !== guard.current) return
      setHistory(items)
      const updated = await api<Session>('/teacher/auth/session')
      if (current && version === guard.current) setSession(updated)
    }).catch(cause => {
      if (current && version === guard.current) recover(cause, 'Report unavailable.')
    })
    return () => { current = false }
  }, [token, reportId, tab, generation, recover])

  async function login(event: FormEvent) {
    event.preventDefault()
    if (submitLock.current || !navigator.onLine || logoutPending()) return
    submitLock.current = true
    setBusy(true)
    setError('')
    const version = guard.current
    try {
      const result = await post<Session>('/teacher/auth/login', { pin })
      if (version === guard.current) {
        setTab('reports')
        setFilter('active')
        setSession(result)
      } else {
        logoutPending(true)
        await revoke()
      }
    } catch (cause) {
      if (version === guard.current) setError(cause instanceof TeacherError ? cause.message : 'Teacher service is unavailable.')
    } finally {
      submitLock.current = false
      if (version === guard.current) { setBusy(false); setPin('') }
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!action || !session || submitLock.current) return
    const form = new FormData(event.currentTarget)
    const displayName = String(form.get('displayName') ?? '').trim()
    const avatar = form.get('avatar')
    if ((action.kind === 'edit' || action.kind === 'add') &&
        (!displayName || [...displayName].length > 40 || /\p{Cc}/u.test(displayName) || !avatar)) {
      setFormError('Enter a name of 1 to 40 characters and choose an avatar.')
      event.currentTarget.querySelector('input')?.focus()
      return
    }
    submitLock.current = true
    setBusy(true)
    setFormError('')
    const version = guard.current
    try {
      const path = '/teacher/students'
      if (action.kind === 'add') await post(path, { displayName, avatar }, session.csrfToken)
      else {
        const endpoint = path + '/' + encodeURIComponent(action.profile.studentId)
        if (action.kind === 'edit') {
          await api(endpoint, { method: 'PATCH', data: { displayName, avatar, version: action.profile.version }, token: session.csrfToken })
        } else {
          await post(endpoint + '/' + action.kind, { version: action.profile.version }, session.csrfToken)
        }
      }
      if (version !== guard.current) return
      setAction(undefined)
      if (action.kind === 'archive') setFilter('archived')
      if (action.kind === 'restore') setFilter('active')
      setGeneration(value => value + 1)
    } catch (cause) {
      if (version !== guard.current) return
      if (cause instanceof TeacherError && cause.status === 401) recover(cause, '')
      else {
        setFormError(cause instanceof TeacherError ? cause.message : 'The outcome is unknown. Cancel and refresh the list before retrying.')
        setGeneration(value => value + 1)
      }
    } finally {
      submitLock.current = false
      if (version === guard.current) setBusy(false)
    }
  }

  function choose(next: Action) { setError(''); setFormError(''); setAction(next) }

  if (checking) return <section className="portal-card pin-card" role="status">Checking teacher access…</section>
  if (!session || !navigator.onLine || logoutPending()) {
    const blocked = !navigator.onLine || logoutPending()
    return <section className="portal-card pin-card">
      <h1>Teacher Portal</h1>
      <p>{blocked ? 'Reconnect to unlock the Teacher Portal.' : 'Enter your six-digit teacher PIN.'}</p>
      {!blocked && <form onSubmit={login}>
        <label>Teacher PIN<input type={visible ? 'text' : 'password'} inputMode="numeric" autoComplete="off"
          required pattern="[0-9]{6}" maxLength={6} value={pin} onChange={event => setPin(event.target.value)} /></label>
        <button type="button" onClick={() => setVisible(!visible)}>{visible ? 'Hide PIN' : 'Show PIN'}</button>{' '}
        <button className="primary" disabled={busy}>Unlock</button>
      </form>}
      {blocked && navigator.onLine && <button onClick={lock}>Retry lock</button>}
      <p role="status">{error}</p>
    </section>
  }

  const previous = action?.kind === 'edit' ? action.profile : undefined
  const confirmation = action?.kind === 'archive' || action?.kind === 'restore' ? action : undefined
  const cancelAction = <button type="button" disabled={busy} onClick={() => setAction(undefined)}>Cancel</button>
  return <>
    <div className="portal-nav">
      <button aria-pressed={tab === 'reports'} onClick={() => { setError(''); setTab('reports') }}>Reports</button>
      <button aria-pressed={tab === 'students'} onClick={() => { setError(''); setTab('students') }}>Students</button>
    </div>
    {error && <p role="alert">{error} <button onClick={() => { setError(''); setGeneration(value => value + 1) }}>Refresh</button></p>}
    {tab === 'students' ? <section className="portal-card">
      <div className="portal-heading"><h1>Student Management</h1><button className="primary" onClick={() => choose({ kind: 'add' })}><span aria-hidden="true">+ </span>Add Student</button></div>
      <div className="portal-nav">
        <button aria-pressed={filter === 'active'} onClick={() => setFilter('active')}>Active</button>
        <button aria-pressed={filter === 'archived'} onClick={() => setFilter('archived')}>Archived</button>
      </div>
      {!profiles && !error && <p role="status">Loading students…</p>}
      {profiles?.length === 0 && <p>{filter === 'active' ? 'Add a student to start learning.' : 'No archived students.'}</p>}
      <div className="profile-list">{profiles?.filter(profile => (profile.archivedAt === null) === (filter === 'active')).map(profile =>
        <div className="profile-row" key={profile.studentId}><Art path={profile.avatar} /><div><strong>{profile.displayName}</strong>
          <small>{profile.archivedAt ? 'Archived' : 'Active'} · {profile.studentId.slice(0, 8)}</small></div>
          {!profile.archivedAt && <button onClick={() => choose({ kind: 'edit', profile })}>Edit</button>}
          <button onClick={() => choose({ kind: profile.archivedAt ? 'restore' : 'archive', profile })}>{profile.archivedAt ? 'Restore' : 'Archive'}</button>
        </div>)}</div>
    </section> : <ReportsPanel reportId={reportId} history={history} profiles={profiles} error={error}
      activityTitle={activityTitle} select={id => { setError(''); setReportId(id) }} />}
    {action && <Modal className={confirmation ? 'confirmation-dialog' : 'profile-form'}
      title={confirmation ? (confirmation.kind === 'archive' ? 'Archive ' : 'Restore ') + confirmation.profile.displayName + '?' : previous ? 'Edit Student' : 'Add Student'}
      close={() => { if (!busy) setAction(undefined) }}>
      <form onSubmit={save}>
        {confirmation ? <p>{confirmation.kind === 'archive'
          ? confirmation.profile.displayName + ' will be removed from the active roster. Learning history is retained.'
          : confirmation.profile.displayName + ' will return to the active roster.'}</p> : <>
          <label>Display name<input name="displayName" defaultValue={previous?.displayName} required /></label>
          <fieldset><legend>Choose avatar</legend><div className="avatar-picker">
            {Array.from({ length: 5 }, (_, i) => {
              const path = 'avatars/student-0' + (i + 1) + '.png'
              return <label key={path}><Art path={path} /><input type="radio" name="avatar" value={path} aria-label={'Avatar ' + (i + 1)}
                defaultChecked={(previous?.avatar ?? 'avatars/student-01.png') === path} required /></label>
            })}
          </div></fieldset>
        </>}
        <p className="form-error" role="status">{formError}</p>
        <div className="portal-nav">{confirmation && cancelAction}
          <button className="primary" disabled={busy || !!formError}>{busy ? 'Saving…' : confirmation ? (confirmation.kind === 'archive' ? 'Archive' : 'Restore') : 'Save Student'}</button>
          {!confirmation && cancelAction}
        </div>
      </form>
    </Modal>}
  </>
}
