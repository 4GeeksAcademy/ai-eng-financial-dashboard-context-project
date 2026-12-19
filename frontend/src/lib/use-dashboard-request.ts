import { useEffect, useState } from 'react'

type Request<T> = (signal: AbortSignal) => Promise<T>

export function useDashboardRequest<T>(request: Request<T>) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{
    request: Request<T>
    attempt: number
    data: T | null
  } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    request(signal).then(
      data => {
        if (!signal.aborted) setResult({ request, attempt, data })
      },
      () => {
        if (!signal.aborted) setResult({ request, attempt, data: null })
      },
    )
    return () => controller.abort()
  }, [request, attempt])

  const current = result?.request === request && result.attempt === attempt ? result : null
  return {
    data: current?.data ?? null,
    loading: current === null,
    failed: current?.data === null,
    retry: () => setAttempt(previous => previous + 1),
  }
}