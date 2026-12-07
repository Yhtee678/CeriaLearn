import { useEffect, useRef, type ReactNode } from 'react'
import { mediaUrl, retainedImages } from './audio'

export function Art({ path, alt = '', className }: { path: string; alt?: string; className?: string }) {
  return <img src={retainedImages.get(path) ?? mediaUrl(path)} alt={alt} className={className} />
}

export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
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
  return <dialog ref={ref} onCancel={event => { event.preventDefault(); close() }}>
    <h2>{title}</h2>
    {children}
  </dialog>
}
