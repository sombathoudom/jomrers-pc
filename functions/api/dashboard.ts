import { json, problem, type ApiHandler } from "../../server/http"
import { salesRepository } from "../../server/sales"

export const onRequestGet: ApiHandler = async ({ request, env, data }) => {
  const month = new URL(request.url).searchParams.get("month")
  if (!month || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month)) {
    return problem("Choose a valid reporting month.", 400)
  }

  return json(await salesRepository(env.DATABASE_URL, data.ownerId).dashboard(month))
}
