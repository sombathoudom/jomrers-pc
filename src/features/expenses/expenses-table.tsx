import { Pencil, Wallet } from "lucide-react"
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { SavedExpense } from "../../../shared/expenses"
import { formatMoney, formatSaleDate } from "../../../shared/sales"
import { DeleteExpense } from "./delete-expense"

export function ExpensesTable({ expenses, pagination, onEdit, onDeleted }: {
  expenses?: SavedExpense[]
  pagination?: ReactNode
  onEdit: (expense: SavedExpense) => void
  onDeleted: (id: string) => void
}) {
  return (
    <Card aria-busy={!expenses} className="min-w-0 self-start">
      <CardHeader>
        <CardTitle><h2>Recorded expenses</h2></CardTitle>
        <CardDescription>Most recent expense dates first.</CardDescription>
      </CardHeader>
      <CardContent>
        {!expenses ? (
          <div role="status" aria-label="Loading expenses" className="flex flex-col gap-3">
            {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </div>
        ) : expenses.length === 0 ? (
          <Empty className="rounded-xl border border-dashed border-border">
            <EmptyHeader>
              <EmptyMedia variant="icon"><Wallet /></EmptyMedia>
              <EmptyTitle>No expenses yet</EmptyTitle>
              <EmptyDescription>Record an expense to see it here.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>{formatSaleDate(expense.spentOn)}</TableCell>
                  <TableCell><Badge variant="secondary">{expense.category}</Badge></TableCell>
                  <TableCell className="min-w-32 max-w-xs wrap-break-word whitespace-pre-wrap text-muted-foreground">{expense.note || "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(expense.amount)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button type="button" size="icon" variant="ghost" aria-label={`Edit ${expense.category} expense`} onClick={() => onEdit(expense)}>
                        <Pencil />
                      </Button>
                      <DeleteExpense expense={expense} onDeleted={() => onDeleted(expense.id)} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {pagination ? <div className="mt-4 flex justify-end">{pagination}</div> : null}
      </CardContent>
    </Card>
  )
}
