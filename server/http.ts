export type Env = {
  DATABASE_URL: string
  NEON_AUTH_BASE_URL: string
  NEON_AUTH_COOKIE_SECRET: string
  OWNER_USER_ID: string
}

export type RequestData = { ownerId: string }
export type ApiHandler = PagesFunction<Env, string, RequestData>

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } })
}

export function problem(error: string, status: number) {
  return json({ error }, status)
}
