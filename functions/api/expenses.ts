import { isDeepStrictEqual } from "node:util"
import { expensesRepository } from "../../server/expenses"
import { json, problem, readJsonBody, type ApiHandler } from "../../server/http"
import { expenseCursorSchema, expenseInputSchema } from "../../shared/expenses"

export const onRequestGet: ApiHandler = async ({ request, env, data }) => {
  const before = new URL(request.url).searchParams.get("before")
  const repository = expensesRepository(env.DATABASE_URL, data.ownerId)
  if (before === null) return json(await repository.list())

  const [spentOn, id, extra] = before.split("/")
  const cursor = expenseCursorSchema.safeParse({ spentOn, id })
  if (!cursor.success || extra !== undefined) return problem("Invalid expenses page.", 400)
  return json(await repository.list(cursor.data))
}

export const onRequestPost: ApiHandler = async ({ request, env, data }) => {
  const body = await readJsonBody(request, 8_000)
  if ("response" in body) return body.response

  const input = expenseInputSchema.safeParse(body.value)
  if (!input.success) return problem("Choose an expense date and category, and enter an amount above zero.", 400)

  const saved = await expensesRepository(env.DATABASE_URL, data.ownerId).create(input.data)
  const stored = expenseInputSchema.safeParse(saved)
  if (!stored.success || !isDeepStrictEqual(stored.data, input.data)) {
    return problem("This expense was already saved with different details. Check the expenses list before trying again.", 409)
  }
  return json({ id: stored.data.id }, 201)
}
