interface LoadingStateProps {
  label?: string
}

export default function LoadingState({
  label = 'yükleniyor…',
}: LoadingStateProps) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-16 text-night/70"
      role="status"
      aria-live="polite"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-night border-t-sunny motion-reduce:animate-none" />
      <p className="font-body text-lg">{label}</p>
    </div>
  )
}
