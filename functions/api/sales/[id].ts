import { z } from "zod"
import { json, problem, type ApiHandler } from "../../../server/http"
import { salesRepository } from "../../../server/sales"

export const onRequestGet: ApiHandler = async ({ params, env, data }) => {
  const id = z.uuid().safeParse(params.id)
  if (!id.success) return problem("Invoice not found.", 404)

  const sale = await salesRepository(env.DATABASE_URL, data.ownerId).find(id.data)
  return sale ? json(sale) : problem("Invoice not found.", 404)
}
