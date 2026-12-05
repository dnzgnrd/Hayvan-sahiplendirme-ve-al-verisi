import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'sunny' | 'mint' | 'blush' | 'sky' | 'night' | 'white'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: Variant
  fullWidth?: boolean
}

const variantClasses: Record<Variant, string> = {
  sunny: 'bg-sunny hover:brightness-105',
  mint: 'bg-mint hover:brightness-105',
  blush: 'bg-blush text-white hover:brightness-105',
  sky: 'bg-sky hover:brightness-105',
  night: 'bg-night text-white hover:brightness-110',
  white: 'bg-white hover:bg-lilac',
}

export default function Button({
  children,
  variant = 'sunny',
  fullWidth = false,
  className = '',
  type = 'button',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={[
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-3 border-night',
        'px-5 py-2.5 font-display text-base font-semibold text-night',
        'shadow-sticker-sm sm:shadow-sticker transition-transform duration-100',
        'enabled:active:translate-y-[5px] enabled:active:shadow-none',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:ring-4 focus-visible:ring-sky/70',
        variantClasses[variant],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </button>
  )
}
