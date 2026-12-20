import { useState, type MouseEvent } from "react"
import { Trash2 } from "lucide-react"
import { ErrorNotice } from "@/components/feedback"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { api, errorMessage } from "@/lib/api"
import type { SavedExpense } from "../../../shared/expenses"
import { formatMoney, formatSaleDate } from "../../../shared/sales"

export function DeleteExpense({ expense, onDeleted }: { expense: SavedExpense; onDeleted: () => void }) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function confirm(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    if (pending) return

    setPending(true)
    setError("")
    try {
      await api(`/expenses/${expense.id}`, {
        method: "DELETE",
        body: JSON.stringify({ revision: expense.revision }),
      })
      setOpen(false)
      onDeleted()
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => {
      if (pending) return
      setOpen(next)
      if (!next) setError("")
    }}>
      <AlertDialogTrigger asChild>
        <Button type="button" size="icon" variant="ghost" aria-label={`Delete ${expense.category} expense`}>
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete expense?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes the {formatMoney(expense.amount)} {expense.category} expense from {formatSaleDate(expense.spentOn)}.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? <ErrorNotice message={error} /> : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={pending} onClick={confirm}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            {pending ? "Deleting…" : "Delete expense"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
