import { ArrowLeft, ArrowRight } from "lucide-react"
import { useRef, useState } from "react"
import { ErrorNotice } from "@/components/feedback"
import { PageHeading } from "@/components/page-heading"
import { Button } from "@/components/ui/button"
import { useResource } from "@/hooks/use-resource"
import type { ExpensesPage, SavedExpense } from "../../../shared/expenses"
import { ExpenseForm } from "./expense-form"
import { ExpensesTable } from "./expenses-table"

export function Expenses() {
  const [cursors, setCursors] = useState<string[]>([])
  const [editing, setEditing] = useState<SavedExpense>()
  const form = useRef<HTMLDivElement>(null)
  const cursor = cursors.at(-1)
  const { value, retry } = useResource<ExpensesPage>(cursor ? `/expenses?before=${encodeURIComponent(cursor)}` : "/expenses")
  const next = value?.data?.nextCursor

  function previousPage() {
    setCursors((pages) => pages.slice(0, -1))
  }

  function refreshExpenses() {
    setCursors([])
    retry()
  }

  return (
    <>
      <PageHeading eyebrow="Records" title="Expenses" description="Keep a categorized record of business spending outside individual sales." />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div ref={form}>
          <ExpenseForm
            key={editing ? `${editing.id}:${editing.revision}` : "new"}
            expense={editing}
            onCancel={() => setEditing(undefined)}
            onSaved={() => {
              setEditing(undefined)
              refreshExpenses()
            }}
          />
        </div>
        {value?.error ? (
          <div>
            <ErrorNotice message={value.error} retry={retry} />
            {cursor ? <Button className="mt-4" variant="outline" onClick={previousPage}>Previous page</Button> : null}
          </div>
        ) : (
          <ExpensesTable expenses={value?.data?.expenses} onEdit={(expense) => {
            setEditing(expense)
            form.current?.scrollIntoView({ block: "nearest" })
          }} onDeleted={(id) => {
            setEditing((current) => current?.id === id ? undefined : current)
            refreshExpenses()
          }} pagination={cursor || next ? (
            <nav aria-label="Expense pages" className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" disabled={!cursor} onClick={previousPage}>
                <ArrowLeft data-icon="inline-start" /> Previous
              </Button>
              <span className="text-sm text-muted-foreground">Page {cursors.length + 1}</span>
              <Button size="sm" variant="outline" disabled={!next} onClick={() => next && setCursors((pages) => [...pages, next])}>
                Next <ArrowRight data-icon="inline-end" />
              </Button>
            </nav>
          ) : undefined} />
        )}
      </div>
    </>
  )
}
