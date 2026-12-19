import { RefreshCw } from 'lucide-react'

export function RequestError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-foreground">
      <p role="alert">{message}</p>
      <button type="button" aria-label={`Retry: ${message}`} onClick={onRetry} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2">
        <RefreshCw size={16} aria-hidden="true" />
        Retry
      </button>
    </div>
  )
}