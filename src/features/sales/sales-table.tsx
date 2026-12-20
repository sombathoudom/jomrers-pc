import { ArrowUpRight, Pencil, Plus, ReceiptText } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { formatInvoiceNumber, formatMoney, formatSaleDate, type SaleSummary } from "../../../shared/sales"

export function SalesTable({ sales, title, action, headerAction, filtered = false }: {
  sales?: SaleSummary[]
  title: string
  action?: React.ReactNode
  headerAction?: React.ReactNode
  filtered?: boolean
}) {
  return (
    <Card aria-busy={!sales} className="gap-4">
      <CardHeader className="px-4 sm:px-6">
        <CardTitle><h2 className="text-lg tracking-tight">{title}</h2></CardTitle>
        <CardDescription>{filtered ? "Sales recorded for the selected period." : "Open a sale to edit it or download its invoice."}</CardDescription>
        {headerAction ? <CardAction>{headerAction}</CardAction> : null}
      </CardHeader>
      <CardContent className="px-4 sm:px-6">
        {!sales ? (
          <div role="status" aria-label="Loading sales" className="flex flex-col gap-3">
            {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </div>
        ) : sales.length === 0 ? (
          <Empty className="gap-4 rounded-xl border border-dashed border-border bg-background/40 px-4 py-7 md:p-8">
            <EmptyHeader>
              <EmptyMedia variant="icon"><ReceiptText /></EmptyMedia>
              <EmptyTitle>{filtered ? "No sales in this period" : "No sales yet"}</EmptyTitle>
              <EmptyDescription>{filtered ? "Choose a different period or open all sales." : "Record your first sale to create an invoice."}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild size="sm" variant="outline">
                <Link to="/sales/new"><Plus data-icon="inline-start" /> Record a sale</Link>
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice / Item</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Sale</TableHead>
                <TableHead className="text-right">Profit</TableHead>
                <TableHead><span className="sr-only">Edit</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((sale) => (
                <TableRow key={sale.id}>
                  <TableCell>
                    <Link to={`/invoices/${sale.id}`} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                      {formatInvoiceNumber(sale.invoiceNumber)} <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Link>
                    <p className="max-w-56 truncate text-muted-foreground">{sale.item}</p>
                  </TableCell>
                  <TableCell><p className="max-w-44 truncate">{sale.customer}</p></TableCell>
                  <TableCell>{formatSaleDate(sale.soldOn)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(sale.price)}</TableCell>
                  <TableCell className={cn("text-right font-semibold tabular-nums", sale.profit < 0 ? "text-destructive" : "text-primary")}>
                    {formatMoney(sale.profit)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="ghost" size="sm">
                      <Link to={`/sales/${sale.id}/edit`} aria-label={`Edit sale ${formatInvoiceNumber(sale.invoiceNumber)}`}><Pencil data-icon="inline-start" /> Edit</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {action ? <div className="mt-4 flex justify-end">{action}</div> : null}
      </CardContent>
    </Card>
  )
}
