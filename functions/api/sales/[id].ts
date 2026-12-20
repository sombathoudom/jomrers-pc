import { z } from "zod"
import { saleEditSchema } from "../../../shared/sale-input"
import { json, problem, readJsonBody, type ApiHandler } from "../../../server/http"
import { matchesSavedSale } from "../../../server/sale-request"
import { salesRepository } from "../../../server/sales"

export const onRequestGet: ApiHandler = async ({ params, env, data }) => {
  const id = z.uuid().safeParse(params.id)
  if (!id.success) return problem("Invoice not found.", 404)

  const sale = await salesRepository(env.DATABASE_URL, data.ownerId).find(id.data)
  return sale ? json(sale) : problem("Invoice not found.", 404)
}

const updateSchema = z.object({
  revision: z.string().regex(/^\d{1,10}$/),
  sale: saleEditSchema,
})

export const onRequestPut: ApiHandler = async ({ params, request, env, data }) => {
  const id = z.uuid().safeParse(params.id)
  if (!id.success) return problem("Sale not found.", 404)

  const body = await readJsonBody(request, 40_000)
  if ("response" in body) return body.response
  const parsed = updateSchema.safeParse(body.value)
  if (!parsed.success || parsed.data.sale.id !== id.data) {
    return problem("Check the sale details and amounts and try again.", 400)
  }

  const repository = salesRepository(env.DATABASE_URL, data.ownerId)
  const { sale, revision } = parsed.data
  if (await repository.update(sale, revision)) return json({ id: id.data })

  const current = await repository.find(id.data)
  if (!current) return problem("Sale not found.", 404)
  if (matchesSavedSale(current, sale)) return json({ id: id.data })

  return problem("This sale changed after you opened it. Reopen the sale to see the latest details before editing again.", 409)
}
