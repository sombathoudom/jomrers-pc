export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body) headers.set("Content-Type", "application/json")

  const response = await fetch(`/api${path}`, { ...init, headers, cache: "no-store" })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok || !body) {
    const message = typeof body === "object" && body !== null && "error" in body && typeof body.error === "string"
      ? body.error
      : "The request could not be completed. Try again."
    throw new Error(message)
  }
  return body as T
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again."
}
