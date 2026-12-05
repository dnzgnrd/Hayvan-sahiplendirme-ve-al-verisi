interface EmptyStateProps {
  message: string
}

export default function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="rounded-3xl border-3 border-dashed border-night/40 bg-white/60 px-6 py-12 text-center">
      <p className="text-lg text-night/80">{message}</p>
    </div>
  )
}
