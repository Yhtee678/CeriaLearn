import type { CSSProperties, ReactNode } from 'react'
import type { ActivityResult, LocalProgressRecord, StudentProfile } from '../../shared/contracts'
import type { Activity } from '../learning/content'
import { Art } from '../components'
import { cssAsset } from './services'

type Coins = (id: string, label?: string) => ReactNode

export function Welcome({ start }: { start: () => void }) {
  return <div className="scene-composition">
            <section className="panel welcome"><h1 className="heading">Welcome to<br /><span className="purple">CeriaLearn!</span></h1>
              <p>Learn, play and grow together.</p>
              <button className="yellow" onClick={start}><span aria-hidden="true">▶ </span>Start Learning</button>
            </section>
            <div className="hero-ground"><Art path="hero/welcome.png" className="hero" /></div>
          </div>
}

export function StudentSelection({ roster, rosterState, cachedAt, choose, retry, coins }: {
  roster: StudentProfile[]; rosterState: 'loading' | 'ready' | 'error'; cachedAt?: string
  choose: (profile: StudentProfile) => void; retry: () => void; coins: Coins
}) {
  const cols = roster.length <= 5 ? Math.max(1, roster.length) : roster.length === 6 ? 3 : roster.length <= 8 ? 4 : 5
  return <section className="selection">
            <div className="panel"><h1>Who is learning today?</h1></div>
            {rosterState === 'loading' && <p role="status">Loading students…</p>}
            {rosterState === 'error' && <p role="alert">The student list is unavailable. <button onClick={retry}>Retry</button></p>}
            {rosterState === 'ready' && <>
              {cachedAt && <p className="panel">Last known student list · {new Date(cachedAt).toLocaleString()}</p>}
              {roster.length === 0 ? <p>No active students. Ask your teacher to add one.</p> :
                <div className="students dynamic-students" style={{ '--cols': cols } as CSSProperties}>
                  {roster.map(profile => <button className="student" key={profile.studentId} onClick={() => { choose(profile) }}>
                    <Art path={profile.avatar} /><strong>{profile.displayName}</strong>{coins(profile.studentId)}
                  </button>)}
                </div>}
            </>}
          </section>
}

export function ActivitySelection({ student, activities, preparing, startError, retry, start, coins }: {
  student: StudentProfile; activities: readonly Activity[]; preparing: boolean; startError: string
  retry: () => void; start: (id: string) => void; coins: Coins
}) {
  return <section>
            <div className="activity-intro"><div className="activity-profile"><Art path={student.avatar} />
              <div><strong>{student.displayName}</strong><small>Ready to learn?</small></div></div>{coins(student.studentId, 'My Coins')}</div>
            <h1>Choose an Activity</h1>
            {preparing && <p className="center" role="status">Preparing activity…</p>}
            {startError && <p className="center" role="alert">{startError} <button onClick={retry}>Retry</button></p>}
            <div className="activities">{activities.map(activity => <article className="activity" key={activity.activityId}>
              <Art path={activity.cover} /><h2>{activity.title}</h2>
              <button className="primary" aria-label={'Play ' + activity.title} disabled={preparing} onClick={() => start(activity.activityId)}><span aria-hidden="true">▶ </span>Play</button>
            </article>)}</div>
          </section>
}

export function Completion({ result, sync, startError, preparing, again, continueLearning, changeStudent, coins }: {
  result: ActivityResult; sync?: LocalProgressRecord; startError: string; preparing: boolean
  again: () => void; continueLearning: () => void; changeStudent: () => void; coins: Coins
}) {
  return <div className="scene-composition">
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
                <div className="reward-coins"><div className="points">You earned {result.pointsEarned} Coins!</div>{coins(result.studentId, 'Total Coins')}</div>
                <div className="reward-status" role="status">{sync?.syncStatus === 'SYNCED' ? 'Synced' : sync?.retryBlocked ? 'Saved on this device · Sync needs attention' : 'Saved on this device · Waiting to sync'}</div>
                {startError && <p role="alert">{startError}</p>}
              </div>
              <div className="actions"><button className="primary" disabled={preparing} onClick={again}>{preparing ? 'Preparing…' : 'Try Again'}</button>
                <button disabled={preparing} onClick={continueLearning}>Continue Learning</button>
                <button disabled={preparing} onClick={changeStudent}>Change Student</button></div>
            </section>
          </div>
}
