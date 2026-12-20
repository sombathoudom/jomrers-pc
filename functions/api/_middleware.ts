import { NeonDbError } from "@neondatabase/serverless"
import { readSession, withSessionCookies } from "../../server/auth"
import { problem, type ApiHandler } from "../../server/http"

const requiredBindings = ["DATABASE_URL", "NEON_AUTH_BASE_URL", "OWNER_USER_ID", "NEON_AUTH_COOKIE_SECRET"] as const
const databaseSetupErrors: Readonly<Record<string, string>> = {
  "42P01": "A required table is missing. Run database/schema.sql in the Neon branch and database used by DATABASE_URL.",
  "42703": "The database schema needs an update. Run database/schema.sql in the Neon branch and database used by DATABASE_URL.",
  "42501": "The database role cannot access the requested table. Check the role selected in Neon Connect.",
  "28P01": "Neon rejected the database credentials. Copy a fresh connection string into the Cloudflare DATABASE_URL runtime secret.",
  "3D000": "The database in DATABASE_URL was not found. Check the branch and database selected in Neon Connect.",
}

export const onRequest: ApiHandler = async (context) => {
  const { env, request, data } = context
  const missing = requiredBindings.filter((name) => !env[name]?.trim())
  if (missing.length) {
    return problem(`Server setup is incomplete. Missing Cloudflare runtime variables: ${missing.join(", ")}.`, 503)
  }
  if (env.NEON_AUTH_COOKIE_SECRET.trim().length < 32) {
    return problem("Server setup is incomplete. NEON_AUTH_COOKIE_SECRET must be at least 32 characters.", 503)
  }

  const url = new URL(request.url)
  if (request.method !== "GET" && request.method !== "HEAD" && request.headers.get("Origin") !== url.origin) {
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
    const code = error instanceof NeonDbError && /^[A-Z0-9]{5}$/.test(error.code ?? "") ? error.code : undefined
    console.error(`Jomrers PC API: ${request.method} ${url.pathname} failed (${code ? `${name} ${code}` : name})`)
    if (code && databaseSetupErrors[code]) return problem(databaseSetupErrors[code], 503)
    return problem("The request could not be completed. Try again in a moment.", 500)
  }
}
