import { useRef, useState, type FormEvent } from "react"
import { CheckCircle2, Pencil, Plus } from "lucide-react"
import { ErrorNotice } from "@/components/feedback"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { api, errorMessage } from "@/lib/api"
import { EXPENSE_CATEGORIES, expenseInputSchema, MAX_EXPENSE_NOTE_LENGTH, type SavedExpense } from "../../../shared/expenses"
import { localDate, parseMoney } from "../../../shared/sales"

export function ExpenseForm({ expense, onCancel, onSaved }: {
  expense?: SavedExpense
  onCancel: () => void
  onSaved: () => void
}) {
  const [id, setId] = useState(() => expense?.id ?? crypto.randomUUID())
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)
  const saving = useRef(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return

    const form = event.currentTarget
    const fields = new FormData(form)
    const parsed = expenseInputSchema.safeParse({
      id,
      spentOn: fields.get("spentOn"),
      category: fields.get("category"),
      amount: parseMoney(String(fields.get("amount") ?? "")),
      note: fields.get("note"),
    })
    setSaved(false)
    if (!parsed.success) {
      setError("Choose a date and category, and enter a valid expense amount above zero.")
      return
    }

    saving.current = true
    setPending(true)
    setError("")
    try {
      await api(expense ? `/expenses/${id}` : "/expenses", {
        method: expense ? "PUT" : "POST",
        body: JSON.stringify(expense ? { revision: expense.revision, expense: parsed.data } : parsed.data),
      })
      if (!expense) {
        form.reset()
        setId(crypto.randomUUID())
        setSaved(true)
      }
      onSaved()
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      saving.current = false
      setPending(false)
    }
  }

  return (
    <Card className="self-start">
      <CardHeader>
        <CardTitle><h2>{expense ? "Edit expense" : "Record an expense"}</h2></CardTitle>
        <CardDescription>{expense ? "Update this record and the totals for its reporting period." : "Use this for business expenses you track separately from individual sales."}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          {error ? <ErrorNotice message={error} /> : null}
          {saved ? <Alert role="status"><CheckCircle2 /><AlertTitle>Expense saved</AlertTitle></Alert> : null}
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="expense-date">Expense date</FieldLabel>
              <Input id="expense-date" name="spentOn" type="date" defaultValue={expense?.spentOn ?? localDate()} required />
            </Field>
            <Field>
              <FieldLabel htmlFor="expense-category">Category</FieldLabel>
              <NativeSelect id="expense-category" name="category" defaultValue={expense?.category ?? ""} required>
                <NativeSelectOption value="" disabled>Select a category</NativeSelectOption>
                {EXPENSE_CATEGORIES.map((category) => <NativeSelectOption key={category} value={category}>{category}</NativeSelectOption>)}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="expense-amount">Amount (USD)</FieldLabel>
              <Input id="expense-amount" name="amount" inputMode="decimal" pattern={"[0-9]{1,6}(\\.[0-9]{0,2})?"} title="Use up to two decimal places, e.g. 25.00" placeholder="0.00" defaultValue={expense ? (expense.amount / 100).toFixed(2) : undefined} required />
            </Field>
            <Field>
              <FieldLabel htmlFor="expense-note">Note (optional)</FieldLabel>
              <Textarea id="expense-note" name="note" rows={3} maxLength={MAX_EXPENSE_NOTE_LENGTH} placeholder="What was this expense for?" defaultValue={expense?.note} />
            </Field>
          </FieldGroup>
          <div className="flex flex-wrap justify-end gap-2">
            {expense ? <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>Cancel edit</Button> : null}
            <Button type="submit" disabled={pending}>
              {pending ? <Spinner data-icon="inline-start" /> : expense ? <Pencil data-icon="inline-start" /> : <Plus data-icon="inline-start" />}
              {pending ? "Saving expense…" : expense ? "Save changes" : "Save expense"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
