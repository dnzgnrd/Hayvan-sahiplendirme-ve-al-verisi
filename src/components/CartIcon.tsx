/** Sepet SVG ikonu — emoji yok. */
export default function CartIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M3.5 5h1.6l1.2 9.2a2 2 0 0 0 2 1.8h8.4a2 2 0 0 0 2-1.7L20 8H7"
        stroke="#2A1B3D"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="19.5" r="1.6" fill="#2A1B3D" />
      <circle cx="17" cy="19.5" r="1.6" fill="#2A1B3D" />
    </svg>
  )
}
