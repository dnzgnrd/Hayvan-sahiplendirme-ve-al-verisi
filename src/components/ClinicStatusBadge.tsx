import type { ClinicStatus, ClinicStatusState } from '../utils/clinicStatus'
import { formatClinicStatusLine } from '../utils/clinicStatus'

const stateStyles: Record<
  ClinicStatusState,
  { badge: string; dot?: string }
> = {
  open: {
    badge: 'border-night bg-mint text-night',
    dot: 'bg-night',
  },
  'closing-soon': {
    badge: 'border-night bg-sunny text-night',
  },
  closed: {
    badge: 'border-night bg-blush text-white',
  },
  '24h': {
    badge: 'border-night bg-mint text-night',
    dot: 'bg-night',
  },
}

interface ClinicStatusBadgeProps {
  status: ClinicStatus
  size?: 'sm' | 'md' | 'lg'
  showDetail?: boolean
  className?: string
  live?: boolean
}

export default function ClinicStatusBadge({
  status,
  size = 'md',
  showDetail = true,
  className = '',
  live = true,
}: ClinicStatusBadgeProps) {
  const styles = stateStyles[status.state]
  const text = showDetail
    ? formatClinicStatusLine(status)
    : status.label

  const sizeClass =
    size === 'lg'
      ? 'px-4 py-2 text-sm sm:text-base'
      : size === 'sm'
        ? 'px-2.5 py-0.5 text-xs'
        : 'px-3 py-1 text-xs sm:text-sm'

  const showPulse =
    status.state === 'open' || status.state === '24h'

  return (
    <span
      className={[
        'inline-flex max-w-full items-center gap-2 rounded-full border-3 font-bold',
        sizeClass,
        styles.badge,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-live={live ? 'polite' : undefined}
    >
      {showPulse && (
        <span
          className={[
            'inline-block h-2.5 w-2.5 shrink-0 rounded-full',
            styles.dot ?? 'bg-night',
            'clinic-status-pulse',
          ].join(' ')}
          aria-hidden
        />
      )}
      <span className="min-w-0 break-words">{text}</span>
    </span>
  )
}

export const clinicBorderClass: Record<ClinicStatusState, string> = {
  open: '!border-mint',
  'closing-soon': '!border-sunny',
  closed: '!border-blush',
  '24h': '!border-mint',
}
