import { useEffect, useState } from "react"
import { api, errorMessage } from "@/lib/api"

type Resource<T> = { data: T; error?: never } | { data?: never; error: string }

export function useResource<T>(path: string) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ path: string; attempt: number; value: Resource<T> }>()

  useEffect(() => {
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ path, attempt, value: { data } })
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setResult({ path, attempt, value: { error: errorMessage(error) } })
      },
    )
    return () => controller.abort()
  }, [path, attempt])

  return {
    value: result?.path === path && result.attempt === attempt ? result.value : undefined,
    retry: () => setAttempt((value) => value + 1),
  }
}
