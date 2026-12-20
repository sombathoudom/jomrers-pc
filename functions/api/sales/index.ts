import { saleInputSchema } from "../../../shared/sale-input"
import { json, problem, readJsonBody, type ApiHandler } from "../../../server/http"
import { matchesSavedSale } from "../../../server/sale-request"
import { salesRepository } from "../../../server/sales"

export const onRequestGet: ApiHandler = async ({ request, env, data }) => {
  const value = new URL(request.url).searchParams.get("before")
  const cursor = value === null ? null : Number(value)
  if (cursor !== null && (!Number.isInteger(cursor) || cursor < 1 || cursor > 2_147_483_647)) {
    return problem("Invalid sales page.", 400)
  }

  return json(await salesRepository(env.DATABASE_URL, data.ownerId).list(cursor))
}

export const onRequestPost: ApiHandler = async ({ request, env, data }) => {
  const body = await readJsonBody(request, 40_000)
  if ("response" in body) return body.response

  const parsed = saleInputSchema.safeParse(body.value)
  if (!parsed.success) return problem("Check the sale details and amounts and try again.", 400)

  const saved = await salesRepository(env.DATABASE_URL, data.ownerId).create(parsed.data)
  if (!saved || !matchesSavedSale(saved, parsed.data)) {
    return problem("This sale was already saved with different details. Check Sales History before starting a new sale.", 409)
  }
  return json({ id: parsed.data.id }, 201)
}
