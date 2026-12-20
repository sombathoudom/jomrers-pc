import { readSession, withSessionCookies } from "../../server/auth"
import { problem, type ApiHandler } from "../../server/http"

export const onRequest: ApiHandler = async (context) => {
  const { env, request, data } = context
  if (!env.DATABASE_URL || !env.NEON_AUTH_BASE_URL || !env.OWNER_USER_ID || !env.NEON_AUTH_COOKIE_SECRET || env.NEON_AUTH_COOKIE_SECRET.length < 32) {
    return problem("Server setup is incomplete. Check the Cloudflare environment variables.", 503)
  }

  const url = new URL(request.url)
  if (request.method === "POST" && request.headers.get("Origin") !== url.origin) {
    return problem("This request must come from the Jomrers PC app.", 403)
  }

  try {
    if (url.pathname.startsWith("/api/auth/")) return await context.next()

    const { ownerId, source } = await readSession(request, env)
    if (!ownerId) return problem("Sign in with the owner account to continue.", 401)
    data.ownerId = ownerId
    const response = await context.next()
    return withSessionCookies(new Response(response.body, response), source)
  } catch (error) {
    const name = error instanceof Error ? error.name : "Error"
    console.error(`Jomrers PC API: ${request.method} ${url.pathname} failed (${name})`)
    return problem("The request could not be completed. Try again in a moment.", 500)
  }
}
