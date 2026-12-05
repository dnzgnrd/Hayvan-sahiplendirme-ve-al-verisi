import { useEffect, type ReactNode } from 'react'
import Button from './Button'

interface ModalProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

export default function Modal({ open, title, onClose, children }: ModalProps) {
  useEffect(() => {
    if (!open) return

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-night/50 p-0 sm:items-center sm:p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={[
          'flex max-h-[min(92dvh,100%)] w-full max-w-lg flex-col overflow-hidden',
          'rounded-t-3xl border-3 border-night bg-lilac shadow-sticker',
          'sm:rounded-3xl',
          'pb-[env(safe-area-inset-bottom)]',
        ].join(' ')}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b-3 border-night/10 px-5 py-4 sm:px-6">
          <h2 id="modal-title" className="min-w-0 break-words font-display text-2xl text-night">
            {title}
          </h2>
          <Button
            variant="white"
            className="!min-h-11 !min-w-11 !px-3 !py-1 text-lg"
            onClick={onClose}
            aria-label="Kapat"
          >
            ×
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:pb-6">
          {children}
        </div>
      </div>
    </div>
  )
}
