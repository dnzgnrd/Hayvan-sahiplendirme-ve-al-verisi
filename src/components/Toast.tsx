import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'

interface ToastItem {
  id: number
  message: string
  actionLabel?: string
  actionTo?: string
}

interface ShowToastOptions {
  actionLabel?: string
  actionTo?: string
}

interface ToastContextValue {
  showToast: (message: string, options?: ShowToastOptions) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

/** Alt sepet çubuğu (~4.5rem) + safe area üstünde toast */
export const TOAST_BOTTOM_OFFSET =
  'pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-[max(1rem,env(safe-area-inset-bottom))]'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const showToast = useCallback(
    (message: string, options?: ShowToastOptions) => {
      const id = Date.now() + Math.floor(Math.random() * 1000)
      setToasts((prev) => [
        ...prev,
        {
          id,
          message,
          actionLabel: options?.actionLabel,
          actionTo: options?.actionTo,
        },
      ])
    },
    [],
  )

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 px-4 ${TOAST_BOTTOM_OFFSET}`}
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <ToastBubble
            key={toast.id}
            message={toast.message}
            actionLabel={toast.actionLabel}
            actionTo={toast.actionTo}
            onDone={() => dismiss(toast.id)}
          />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

function ToastBubble({
  message,
  actionLabel,
  actionTo,
  onDone,
}: {
  message: string
  actionLabel?: string
  actionTo?: string
  onDone: () => void
}) {
  const paused = useRef(false)
  const remaining = useRef(4000)
  const started = useRef(Date.now())
  const timer = useRef<number | null>(null)

  const clear = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }

  const schedule = useCallback(() => {
    clear()
    started.current = Date.now()
    timer.current = window.setTimeout(() => {
      if (!paused.current) onDone()
    }, remaining.current)
  }, [onDone])

  useEffect(() => {
    schedule()
    return clear
  }, [schedule])

  const pause = () => {
    if (paused.current) return
    paused.current = true
    remaining.current = Math.max(
      0,
      remaining.current - (Date.now() - started.current),
    )
    clear()
  }

  const resume = () => {
    if (!paused.current) return
    paused.current = false
    schedule()
  }

  return (
    <div
      className="pointer-events-auto flex max-w-sm flex-wrap items-center justify-center gap-2 rounded-2xl border-3 border-night bg-sunny px-4 py-3 text-center text-sm font-bold shadow-sticker-sm"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      <span>{message}</span>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex min-h-11 items-center rounded-xl border-3 border-night bg-white px-3 py-1 text-sm font-bold underline-offset-2 hover:underline"
          onClick={onDone}
        >
          {actionLabel}
        </Link>
      )}
    </div>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast yalnızca ToastProvider içinde kullanılabilir.')
  }
  return ctx
}
