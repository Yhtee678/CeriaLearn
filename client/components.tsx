import { useEffect, useRef, type ReactNode } from 'react'
import { mediaUrl, retainedImages } from './audio'

export function Art({ path, alt = '', className }: { path: string; alt?: string; className?: string }) {
  return <img src={retainedImages.get(path) ?? mediaUrl(path)} alt={alt} className={className} />
}

export function Modal({ title, children, close, className }: {
  title: string; children: ReactNode; close: () => void; className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    const trigger = document.activeElement as HTMLElement | null
    dialog.showModal()
    return () => {
      dialog.close()
      trigger?.focus()
    }
  }, [])
  return <dialog ref={ref} className={className} aria-label={title} onCancel={event => { event.preventDefault(); close() }}>
    <h2>{title}</h2>
    {children}
  </dialog>
}

export function Speaker({ label, muted, play }: { label: string; muted: boolean; play: () => void }) {
  return <button type="button" className="speaker" aria-label={label} title={muted ? 'Voice is muted' : label}
    disabled={muted} onClick={play}>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" /></svg>
  </button>
}
