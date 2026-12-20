import { isDeepStrictEqual } from "node:util"
import { z } from "zod"
import { expensesRepository } from "../../../server/expenses"
import { json, problem, readJsonBody, type ApiHandler } from "../../../server/http"
import { expenseInputSchema, expenseRevisionSchema } from "../../../shared/expenses"

const updateSchema = expenseRevisionSchema.extend({ expense: expenseInputSchema })
const staleMessage = "This expense has changed. Refresh the list before trying again."

export const onRequestPut: ApiHandler = async ({ params, env, data, request }) => {
  const id = z.uuid().safeParse(params.id)
  if (!id.success) return problem("Expense not found.", 404)

  const body = await readJsonBody(request, 8_000)
  if ("response" in body) return body.response
  const input = updateSchema.safeParse(body.value)
  if (!input.success || input.data.expense.id !== id.data) {
    return problem("Choose an expense date and category, and enter an amount above zero.", 400)
  }

  const repository = expensesRepository(env.DATABASE_URL, data.ownerId)
  const { expense, revision } = input.data
  if (await repository.update(expense, revision)) return json({ id: id.data })

  const current = await repository.find(id.data)
  if (!current) return problem("Expense not found.", 404)
  const stored = expenseInputSchema.safeParse(current)
  if (stored.success && isDeepStrictEqual(stored.data, expense)) return json({ id: id.data })
  return problem(staleMessage, 409)
}

export const onRequestDelete: ApiHandler = async ({ params, env, data, request }) => {
  const id = z.uuid().safeParse(params.id)
  if (!id.success) return problem("Expense not found.", 404)

  const body = await readJsonBody(request, 256)
  if ("response" in body) return body.response
  const input = expenseRevisionSchema.safeParse(body.value)
  if (!input.success) return problem("Choose an expense from the current list.", 400)

  const repository = expensesRepository(env.DATABASE_URL, data.ownerId)
  if (await repository.remove(id.data, input.data.revision)) return json({ id: id.data })
  if (await repository.find(id.data)) return problem(staleMessage, 409)
  return json({ id: id.data })
}
