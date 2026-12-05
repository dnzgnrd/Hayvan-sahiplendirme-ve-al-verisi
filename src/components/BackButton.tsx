import { useNavigate } from 'react-router-dom'

interface BackButtonProps {
  className?: string
  label?: string
}

/**
 * Geçmiş varsa bir adım geri, yoksa ana sayfaya.
 */
export default function BackButton({
  className = '',
  label = '← Geri',
}: BackButtonProps) {
  const navigate = useNavigate()

  const onClick = () => {
    const state = window.history.state as { idx?: number } | null
    const hasHistory = typeof state?.idx === 'number' && state.idx > 0
    if (hasHistory) {
      navigate(-1)
      return
    }
    navigate('/')
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Geri dön"
      className={[
        'mb-3 inline-flex min-h-11 min-w-11 items-center justify-start gap-1',
        'rounded-2xl border-3 border-transparent px-2 py-2',
        'font-display text-base font-semibold text-night',
        'hover:border-night hover:bg-white hover:shadow-sticker-sm',
        'focus-visible:ring-4 focus-visible:ring-sky/70',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {label}
    </button>
  )
}
