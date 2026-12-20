import { neon } from "@neondatabase/serverless"
import type { Expense, ExpenseCursor, ExpensesPage, SavedExpense } from "../shared/expenses"
import { PAGE_SIZE } from "../shared/sales"

export function expensesRepository(databaseUrl: string, ownerId: string) {
  const sql = neon(databaseUrl)

  async function list(cursor?: ExpenseCursor): Promise<ExpensesPage> {
    const rows = await sql`
      SELECT id, xmin::text AS revision, spent_on::text AS "spentOn", category, amount, note
      FROM expenses
      WHERE owner_id = ${ownerId}
        AND (${cursor?.spentOn ?? null}::date IS NULL
          OR (spent_on, id) < (${cursor?.spentOn ?? null}::date, ${cursor?.id ?? null}::uuid))
      ORDER BY spent_on DESC, id DESC
      LIMIT ${PAGE_SIZE + 1}
    ` as SavedExpense[]

    const expenses = rows.slice(0, PAGE_SIZE)
    const last = expenses.at(-1)
    return {
      expenses,
      nextCursor: rows.length > PAGE_SIZE && last ? `${last.spentOn}/${last.id}` : null,
    }
  }

  async function create(expense: Expense) {
    await sql`
      INSERT INTO expenses (id, owner_id, spent_on, category, amount, note)
      VALUES (${expense.id}, ${ownerId}, ${expense.spentOn}, ${expense.category}, ${expense.amount}, ${expense.note})
      ON CONFLICT (id) DO NOTHING
    `

    return find(expense.id)
  }

  async function find(id: string) {
    const [saved] = await sql`
      SELECT id, xmin::text AS revision, spent_on::text AS "spentOn", category, amount, note
      FROM expenses WHERE id = ${id} AND owner_id = ${ownerId}
    ` as SavedExpense[]
    return saved
  }

  async function update(expense: Expense, revision: string) {
    const [updated] = await sql`
      UPDATE expenses
      SET spent_on = ${expense.spentOn}, category = ${expense.category},
          amount = ${expense.amount}, note = ${expense.note}
      WHERE id = ${expense.id} AND owner_id = ${ownerId} AND xmin::text = ${revision}
      RETURNING id
    `
    return Boolean(updated)
  }

  async function remove(id: string, revision: string) {
    const [deleted] = await sql`
      DELETE FROM expenses
      WHERE id = ${id} AND owner_id = ${ownerId} AND xmin::text = ${revision}
      RETURNING id
    `
    return Boolean(deleted)
  }

  return { list, create, find, update, remove }
}
