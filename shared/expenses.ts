import { z } from "zod"
import { MAX_AMOUNT } from "./sales.ts"

export const EXPENSE_CATEGORIES = [
  "Shipping",
  "Supplies",
  "Tools & equipment",
  "Software",
  "Marketing",
  "Rent & utilities",
  "Other",
] as const
export const MAX_EXPENSE_NOTE_LENGTH = 600

export const expenseInputSchema = z.object({
  id: z.uuid(),
  spentOn: z.iso.date(),
  category: z.enum(EXPENSE_CATEGORIES),
  amount: z.number().int().positive().max(MAX_AMOUNT),
  note: z.string().trim().max(MAX_EXPENSE_NOTE_LENGTH),
})

export type Expense = z.infer<typeof expenseInputSchema>
export const expenseRevisionSchema = z.object({ revision: z.string().regex(/^\d{1,10}$/) })
export type SavedExpense = Expense & z.infer<typeof expenseRevisionSchema>
export type ExpensesPage = { expenses: SavedExpense[]; nextCursor: string | null }

export const expenseCursorSchema = expenseInputSchema.pick({ spentOn: true, id: true })
export type ExpenseCursor = z.infer<typeof expenseCursorSchema>
