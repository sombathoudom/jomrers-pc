import { readSession, signIn, signOut, withSessionCookies } from "../../../server/auth"
import { json, problem, type ApiHandler } from "../../../server/http"

export const onRequestGet: ApiHandler = async ({ params, request, env }) => {
  if (params.action !== "session") return problem("Not found.", 404)
  const { ownerId, source } = await readSession(request, env)
  return withSessionCookies(json({ signedIn: Boolean(ownerId) }), source)
}

export const onRequestPost: ApiHandler = ({ params, request, env }) => {
  if (params.action === "sign-in") return signIn(request, env)
  if (params.action === "sign-out") return signOut(request, env)
  return problem("Not found.", 404)
}
