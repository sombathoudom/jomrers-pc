import { json, problem, type ApiHandler } from "../../server/http"
import { salesRepository } from "../../server/sales"
import { parseSalesPeriod, salesDateRange } from "../../shared/sales-period"

export const onRequestGet: ApiHandler = async ({ request, env, data }) => {
  const period = parseSalesPeriod(new URL(request.url).searchParams)
  if (!period) return problem("Choose a valid month or a date range with the start on or before the end.", 400)

  return json(await salesRepository(env.DATABASE_URL, data.ownerId).dashboard(salesDateRange(period)))
}
