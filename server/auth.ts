import { handleAuthProxyRequest } from "@neon/auth/server"
import { z } from "zod"
import { json, problem, type Env } from "./http"

const userResponse = z.object({ user: z.object({ id: z.string() }) })
const credentials = z.object({ email: z.email().max(254), password: z.string().min(1).max(256) })

function proxy(request: Request, env: Env, path: string, body?: object) {
  const origin = new URL(request.url).origin
  const headers = new Headers({
    Origin: origin,
    Cookie: request.headers.get("Cookie") ?? "",
    "Content-Type": "application/json",
  })
  const upstream = new Request(origin, {
    method: path === "get-session" ? "GET" : "POST",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  return handleAuthProxyRequest({
    request: upstream,
    path,
    baseUrl: env.NEON_AUTH_BASE_URL.replace(/\/$/, ""),
    cookieSecret: env.NEON_AUTH_COOKIE_SECRET,
    sameSite: "strict",
  })
}

export function withSessionCookies(response: Response, source: Response) {
  for (const cookie of source.headers.getSetCookie()) response.headers.append("Set-Cookie", cookie)
  return response
}

export async function readSession(request: Request, env: Env) {
  if (!request.headers.get("Cookie")?.includes("neon-auth.session_token=")) {
    return { ownerId: null, source: new Response() }
  }
  const source = await proxy(request, env, "get-session")
  if (source.status >= 500) throw new Error("Auth service unavailable")
  const session = userResponse.safeParse(await source.json().catch(() => null))
  const ownerId = source.ok && session.success && session.data.user.id === env.OWNER_USER_ID
    ? session.data.user.id
    : null
  return { ownerId, source }
}

export async function signIn(request: Request, env: Env) {
  const input = credentials.safeParse(await request.json().catch(() => null))
  if (!input.success) return problem("Enter your email and password.", 400)

  const source = await proxy(request, env, "sign-in/email", input.data)
  if (source.status >= 500) throw new Error("Auth service unavailable")
  const session = userResponse.safeParse(await source.json().catch(() => null))
  if (!source.ok || !session.success || session.data.user.id !== env.OWNER_USER_ID) {
    return problem("Couldn’t sign in. Check your owner email and password.", 401)
  }
  return withSessionCookies(json({ signedIn: true }), source)
}

export async function signOut(request: Request, env: Env) {
  const source = await proxy(request, env, "sign-out", {})
  if (!source.ok) return problem("Couldn’t sign out. Try again.", 502)
  return withSessionCookies(json({ signedIn: false }), source)
}
