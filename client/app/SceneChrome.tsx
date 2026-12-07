import { Art } from '../components'
import { mediaUrl, retainedImages } from '../media'
import type { Screen } from './screens'

const flatBlocks = [[4, 29, 20, -18], [9, 78, 13, 15], [17, 91, 25, -12],
  [86, 17, 18, 24], [94, 42, 12, -20], [91, 85, 26, 18], [6, 57, 10, 25]]
const clusters = [
  { x: 2, y: 78, blocks: [[0, 0, 62, -12, 'purple'], [39, 28, 43, 13, 'yellow'], [8, 48, 30, 8, 'blue']] },
  { x: 89, y: 18, blocks: [[0, 0, 54, 12, 'blue'], [30, 27, 45, -14, 'purple'], [-12, 37, 28, 18, 'yellow']] },
] as const

export function Decorations({ clustered }: { clustered: boolean }) {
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

export function AppHeader({ shown, preparing, saving, teacherUnlocked, navigate, lock, soundEnabled, toggleSound, openAudio }: {
  shown: Screen; preparing: boolean; saving: boolean; teacherUnlocked: boolean
  navigate: (next: Screen) => void; lock: () => void; soundEnabled: boolean
  toggleSound: () => void; openAudio: () => void
}) {
  return <header className="header">
          <button className="logo logo-home" onClick={() => navigate('welcome')} disabled={preparing || saving} aria-label="CeriaLearn Home"><Art path="brand/logo.png" /></button>
          <div className="right">
            {shown === 'welcome' && <button onClick={() => navigate('teacher')} aria-label="Teacher Portal"><span className="header-wide">Teacher Portal</span><span className="header-compact" aria-hidden="true">Teacher</span></button>}
            {(['students', 'activities', 'teacher'] as Screen[]).includes(shown) && <button disabled={preparing} onClick={() => navigate('welcome')}>Home</button>}
            {shown === 'activities' && <button disabled={preparing} onClick={() => navigate('students')} aria-label="Change Student"><span className="header-wide">Change Student</span><span className="header-compact" aria-hidden="true">Student</span></button>}
            {shown === 'learning' && <button disabled={saving} onClick={() => navigate('activities')}><span aria-hidden="true">← </span>Back</button>}
            {shown === 'teacher' && teacherUnlocked && <button onClick={lock}>Lock Portal</button>}
            {shown !== 'teacher' && <>
              <button className="master-sound" aria-label={soundEnabled ? 'Sound On' : 'Sound Off'} aria-pressed={soundEnabled} onClick={toggleSound}><span aria-hidden="true">{soundEnabled ? '🔊' : '🔇'} </span><span className="header-wide">{soundEnabled ? 'Sound On' : 'Sound Off'}</span><span className="header-compact" aria-hidden="true">{soundEnabled ? 'On' : 'Off'}</span></button>
              <button onClick={openAudio} aria-label="Audio Settings"><span className="header-wide">Audio Settings</span><span className="header-compact" aria-hidden="true">Audio</span></button>
            </>}
          </div>
        </header>
}
