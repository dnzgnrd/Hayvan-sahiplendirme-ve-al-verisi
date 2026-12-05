import { Link } from 'react-router-dom'
import './Logo.css'

interface LogoProps {
  compact?: boolean
  className?: string
  onNavigate?: () => void
}

export default function Logo({
  compact = false,
  className = '',
  onNavigate,
}: LogoProps) {
  return (
    <Link
      to="/"
      className={['logo-mark', compact ? 'logo-mark--compact' : '', className]
        .filter(Boolean)
        .join(' ')}
      aria-label="Patili Dostlar ana sayfa"
      onClick={onNavigate}
    >
      <svg
        className="logo-paw"
        viewBox="-20 -20 40 40"
        width={compact ? 28 : 36}
        height={compact ? 28 : 36}
        aria-hidden="true"
      >
        <ellipse
          className="logo-pad"
          cx="0"
          cy="6"
          rx="10"
          ry="8"
          fill="#FFD23F"
          stroke="#2A1B3D"
          strokeWidth="3"
        />
        <circle
          className="logo-toe logo-toe--1"
          cx="-11"
          cy="-5"
          r="4.5"
          fill="#FFD23F"
          stroke="#2A1B3D"
          strokeWidth="3"
        />
        <circle
          className="logo-toe logo-toe--2"
          cx="-4"
          cy="-11"
          r="4.5"
          fill="#FFD23F"
          stroke="#2A1B3D"
          strokeWidth="3"
        />
        <circle
          className="logo-toe logo-toe--3"
          cx="5"
          cy="-11"
          r="4.5"
          fill="#FFD23F"
          stroke="#2A1B3D"
          strokeWidth="3"
        />
        <circle
          className="logo-toe logo-toe--4"
          cx="12"
          cy="-4"
          r="4.5"
          fill="#FFD23F"
          stroke="#2A1B3D"
          strokeWidth="3"
        />
      </svg>
      <span className="font-display text-xl text-night sm:text-2xl">
        Patili Dostlar
      </span>
    </Link>
  )
}
